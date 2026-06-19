import type { IntelligenceEntityType, Prisma, PublicIntelligenceResultStatus, PublicIntelligenceSourceType } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import { domainEvents, type ActorContext } from "../../domain/domain-event.service.js";
import { AppError } from "../../errors/app-error.js";
import { caseAccess } from "../../security/case-access.service.js";
import type { DbClient } from "../cases/case.repository.js";
import { PublicIntelligenceRepository } from "./public-intelligence.repository.js";

type SearchSourceInput = {
  sourceName: string;
  sourceUrl: string;
  sourceType: PublicIntelligenceSourceType;
  title?: string;
  summary?: string;
  extractedEntities?: Record<string, unknown>;
};

type SearchInput = {
  caseId?: string;
  name?: string;
  phoneNumber?: string;
  email?: string;
  username?: string;
  vehicleNumber?: string;
  alias?: string;
  location?: string;
  sources: SearchSourceInput[];
};

export class PublicIntelligenceService {
  constructor(private readonly repository = new PublicIntelligenceRepository()) {}

  async list(user: Express.User, caseId?: string) {
    if (caseId) {
      const found = await caseAccess.assertCanAccessPublicCaseId(caseId, user);
      return this.repository.listSearches({ caseId: found.id });
    }
    const scope = caseAccess.caseScopeWhere(user);
    return this.repository.listSearches({
      OR: [
        { searchedById: user.id },
        { case: scope }
      ]
    });
  }

  async get(id: string, user: Express.User) {
    const search = await this.repository.findSearchById(id);
    if (!search) throw new AppError(404, "PUBLIC_SEARCH_NOT_FOUND", "Public intelligence search was not found.");
    if (search.caseId) await caseAccess.assertCanAccessInternalCaseId(search.caseId, user);
    else if (search.searchedById !== user.id && !caseAccess.canAccessAllCases(user)) {
      throw new AppError(403, "PUBLIC_SEARCH_ACCESS_DENIED", "You do not have access to this public intelligence search.");
    }
    return search;
  }

  async create(input: SearchInput, user: Express.User, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const foundCase = input.caseId ? await caseAccess.assertCanAccessPublicCaseId(input.caseId, user) : undefined;
      const search = await this.repository.createSearch({
        caseId: foundCase?.id,
        searchedById: user.id,
        name: input.name,
        phoneNumber: input.phoneNumber,
        email: input.email,
        username: input.username,
        vehicleNumber: input.vehicleNumber,
        alias: input.alias,
        location: input.location
      }, tx);

      for (const source of input.sources) {
        const resolution = this.resolveSource(input, source);
        await this.repository.createResult({
          searchId: search.id,
          sourceName: source.sourceName,
          sourceUrl: source.sourceUrl,
          sourceType: source.sourceType,
          confidenceScore: resolution.confidence,
          title: source.title,
          summary: source.summary,
          extractedEntities: source.extractedEntities as Prisma.InputJsonValue,
          matchConfidence: resolution.confidence,
          matchReasons: resolution.matchReasons,
          conflictingSignals: resolution.conflictingSignals
        }, tx);
      }

      if (foundCase) {
        await domainEvents.record(tx, {
          timeline: {
            caseId: foundCase.id,
            eventType: "PUBLIC_INTELLIGENCE_SEARCHED",
            title: "Public-source intelligence search recorded",
            actorId: user.id,
            metadata: { searchId: search.id, sourceCount: input.sources.length }
          },
          audit: {
            actionType: "PUBLIC_INTELLIGENCE_SEARCHED",
            targetEntity: "PublicIntelligenceSearch",
            targetId: search.id,
            actor,
            caseId: foundCase.id,
            metadata: { sourceCount: input.sources.length }
          }
        });
      } else {
        await domainEvents.createAudit(tx, {
          actionType: "PUBLIC_INTELLIGENCE_SEARCHED",
          targetEntity: "PublicIntelligenceSearch",
          targetId: search.id,
          actor,
          metadata: { sourceCount: input.sources.length }
        });
      }

      return this.repository.findSearchById(search.id, tx);
    });
  }

  async reviewResult(resultId: string, input: { reviewStatus: Exclude<PublicIntelligenceResultStatus, "PENDING_REVIEW">; reviewNotes?: string }, user: Express.User, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const result = await this.requireResult(resultId, tx);
      if (result.search.caseId) await caseAccess.assertCanAccessInternalCaseId(result.search.caseId, user);
      const reviewed = await tx.publicIntelligenceResult.update({
        where: { id: resultId },
        data: {
          reviewStatus: input.reviewStatus,
          reviewNotes: input.reviewNotes,
          reviewedById: user.id,
          reviewedAt: new Date()
        }
      });
      if (input.reviewStatus === "APPROVED" && result.search.caseId) {
        await this.materializeApprovedFinding(tx, result.search.caseId, result);
      }
      if (result.search.caseId) {
        await domainEvents.record(tx, {
          timeline: {
            caseId: result.search.caseId,
            eventType: "PUBLIC_INTELLIGENCE_REVIEWED",
            title: "Public-source intelligence result reviewed",
            actorId: user.id,
            metadata: { resultId, reviewStatus: input.reviewStatus }
          },
          audit: {
            actionType: "PUBLIC_INTELLIGENCE_REVIEWED",
            targetEntity: "PublicIntelligenceResult",
            targetId: resultId,
            actor,
            caseId: result.search.caseId,
            metadata: { reviewStatus: input.reviewStatus }
          }
        });
      }
      return reviewed;
    });
  }

  async generateReport(searchId: string, user: Express.User, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const search = await this.repository.findSearchById(searchId, tx);
      if (!search) throw new AppError(404, "PUBLIC_SEARCH_NOT_FOUND", "Public intelligence search was not found.");
      if (search.caseId) await caseAccess.assertCanAccessInternalCaseId(search.caseId, user);
      const approved = search.results.filter((result) => result.reviewStatus === "APPROVED");
      if (!approved.length) {
        throw new AppError(400, "APPROVED_FINDINGS_REQUIRED", "At least one approved finding is required to generate a report.");
      }
      const risk = this.riskAssessment(search, approved);

      const report = await tx.publicIntelligenceReport.create({
        data: {
          caseId: search.caseId,
          searchId: search.id,
          generatedById: user.id,
          status: "OFFICER_REVIEWED",
          officerReviewStatus: "OFFICER_REVIEWED",
          personSummary: this.personSummary(search) as Prisma.InputJsonValue,
          knownAliases: [search.alias].filter(Boolean) as string[],
          connectedEntities: this.connectedEntities(search, approved) as Prisma.InputJsonValue,
          relatedCases: this.relatedCases(search) as Prisma.InputJsonValue,
          publicMentions: approved.map(this.publicMention) as Prisma.InputJsonValue,
          confidenceNotes: this.confidenceNotes(approved),
          riskLevel: risk.riskLevel,
          riskFactors: risk.riskFactors,
          sourcesUsed: approved.map(this.sourceUsed) as Prisma.InputJsonValue,
          confidenceScores: approved.map((result) => ({
            resultId: result.id,
            sourceName: result.sourceName,
            confidenceScore: result.confidenceScore,
            matchConfidence: result.matchConfidence
          })) as Prisma.InputJsonValue
        }
      });

      if (search.caseId) {
        await domainEvents.record(tx, {
          timeline: {
            caseId: search.caseId,
            eventType: "PUBLIC_INTELLIGENCE_REPORT_GENERATED",
            title: "Public-source intelligence report generated",
            actorId: user.id,
            metadata: { reportId: report.id, approvedFindings: approved.length }
          },
          audit: {
            actionType: "PUBLIC_INTELLIGENCE_REPORT_GENERATED",
            targetEntity: "PublicIntelligenceReport",
            targetId: report.id,
            actor,
            caseId: search.caseId,
            metadata: { approvedFindings: approved.length }
          }
        });
      }

      return this.repository.findReportById(report.id, tx);
    });
  }

  async attachReport(reportId: string, publicCaseId: string, user: Express.User, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const foundCase = await caseAccess.assertCanAccessPublicCaseId(publicCaseId, user);
      const report = await this.repository.findReportById(reportId, tx);
      if (!report) throw new AppError(404, "PUBLIC_REPORT_NOT_FOUND", "Public intelligence report was not found.");
      const approved = report.search.results.filter((result) => result.reviewStatus === "APPROVED");
      if (!approved.length) {
        throw new AppError(400, "APPROVED_FINDINGS_REQUIRED", "Only reports with approved findings can be attached to a case.");
      }
      const updated = await tx.publicIntelligenceReport.update({
        where: { id: reportId },
        data: {
          caseId: foundCase.id,
          status: "ATTACHED_TO_CASE",
          officerReviewStatus: "ATTACHED_TO_CASE",
          attachedAt: new Date()
        }
      });
      for (const result of approved) {
        await this.materializeApprovedFinding(tx, foundCase.id, { ...result, search: report.search });
      }
      await domainEvents.record(tx, {
        timeline: {
          caseId: foundCase.id,
          eventType: "PUBLIC_INTELLIGENCE_REPORT_GENERATED",
          title: "Approved public-source intelligence attached to case",
          actorId: user.id,
          metadata: { reportId, approvedFindings: approved.length }
        },
        audit: {
          actionType: "PUBLIC_INTELLIGENCE_REPORT_GENERATED",
          targetEntity: "PublicIntelligenceReport",
          targetId: reportId,
          actor,
          caseId: foundCase.id,
          metadata: { attached: true, approvedFindings: approved.length }
        }
      });
      return updated;
    });
  }

  async getReport(reportId: string, user: Express.User) {
    const report = await this.repository.findReportById(reportId);
    if (!report) throw new AppError(404, "PUBLIC_REPORT_NOT_FOUND", "Public intelligence report was not found.");
    if (report.caseId) await caseAccess.assertCanAccessInternalCaseId(report.caseId, user);
    return report;
  }

  private async requireResult(resultId: string, tx: DbClient) {
    const result = await this.repository.findResultById(resultId, tx);
    if (!result) throw new AppError(404, "PUBLIC_RESULT_NOT_FOUND", "Public intelligence result was not found.");
    return result;
  }

  private resolveSource(search: SearchInput, source: SearchSourceInput) {
    const text = `${source.title ?? ""} ${source.summary ?? ""} ${JSON.stringify(source.extractedEntities ?? {})}`.toLowerCase();
    const matchReasons: string[] = [];
    const conflictingSignals: string[] = [];

    const checks = [
      ["name", search.name],
      ["email", search.email],
      ["username", search.username],
      ["phone", search.phoneNumber],
      ["vehicle", search.vehicleNumber],
      ["alias", search.alias],
      ["location", search.location]
    ] as const;

    for (const [label, value] of checks) {
      if (!value) continue;
      const normalized = label === "phone" ? normalizePhone(value) : value.toLowerCase().trim();
      const sourceText = label === "phone" ? normalizePhone(text) : text;
      if (sourceText.includes(normalized)) matchReasons.push(`${label} matched`);
      else if (["email", "phone", "vehicle"].includes(label)) conflictingSignals.push(`${label} not present in source`);
    }

    const baseBySource: Record<PublicIntelligenceSourceType, number> = {
      PUBLIC_COURT_MENTION: 0.78,
      PUBLIC_REGISTRY: 0.74,
      PUBLIC_DOCUMENT: 0.7,
      PUBLIC_NEWS_MENTION: 0.64,
      PUBLIC_DIRECTORY: 0.58
    };
    const score = Math.min(0.98, baseBySource[source.sourceType] + matchReasons.length * 0.06 - conflictingSignals.length * 0.03);
    return {
      confidence: Number(Math.max(0.1, score).toFixed(2)),
      matchReasons,
      conflictingSignals
    };
  }

  private personSummary(search: Awaited<ReturnType<PublicIntelligenceRepository["findSearchById"]>>) {
    return {
      name: search?.name,
      email: search?.email,
      username: search?.username,
      phoneNumber: search?.phoneNumber,
      vehicleNumber: search?.vehicleNumber,
      location: search?.location
    };
  }

  private connectedEntities(search: NonNullable<Awaited<ReturnType<PublicIntelligenceRepository["findSearchById"]>>>, results: Array<{ extractedEntities: unknown }>) {
    return {
      inputs: {
        name: search.name,
        phoneNumber: search.phoneNumber,
        email: search.email,
        username: search.username,
        vehicleNumber: search.vehicleNumber,
        alias: search.alias,
        location: search.location
      },
      extractedEntities: results.map((result) => result.extractedEntities).filter(Boolean)
    };
  }

  private relatedCases(search: NonNullable<Awaited<ReturnType<PublicIntelligenceRepository["findSearchById"]>>>) {
    return search.case ? [{ caseId: search.case.caseId, title: search.case.title, status: search.case.status }] : [];
  }

  private publicMention(result: { id: string; sourceName: string; sourceUrl: string; sourceType: string; title: string | null; summary: string | null; confidenceScore: number }) {
    return {
      resultId: result.id,
      sourceName: result.sourceName,
      sourceUrl: result.sourceUrl,
      sourceType: result.sourceType,
      title: result.title,
      summary: result.summary,
      confidenceScore: result.confidenceScore
    };
  }

  private sourceUsed(result: { id: string; sourceName: string; sourceUrl: string; sourceType: string; retrievedAt: Date }) {
    return {
      resultId: result.id,
      sourceName: result.sourceName,
      sourceUrl: result.sourceUrl,
      sourceType: result.sourceType,
      retrievedAt: result.retrievedAt
    };
  }

  private confidenceNotes(results: Array<{ sourceName: string; matchReasons: string[]; conflictingSignals: string[] }>) {
    return results.map((result) => {
      const reasons = result.matchReasons.length ? result.matchReasons.join(", ") : "No direct input matches found";
      const conflicts = result.conflictingSignals.length ? ` Conflicts: ${result.conflictingSignals.join(", ")}.` : "";
      return `${result.sourceName}: ${reasons}.${conflicts}`;
    });
  }

  private riskAssessment(
    search: NonNullable<Awaited<ReturnType<PublicIntelligenceRepository["findSearchById"]>>>,
    results: Array<{ extractedEntities: unknown }>
  ) {
    const factors: string[] = [];
    const aliases = new Set([search.alias, ...extractEntityValues(results.map((result) => result.extractedEntities), ["aliases", "alias"])] .filter(Boolean) as string[]);
    const linkedCases = this.relatedCases(search);
    const publicReferences = results.length;
    if (aliases.size > 1) factors.push("multiple aliases");
    if (linkedCases.length > 1) factors.push("multiple linked cases");
    if (publicReferences >= 3) factors.push("multiple public references");
    const riskLevel = factors.length >= 2 ? "HIGH" : factors.length === 1 ? "MEDIUM" : "LOW";
    return { riskLevel: riskLevel as "LOW" | "MEDIUM" | "HIGH", riskFactors: factors };
  }

  private async materializeApprovedFinding(
    tx: DbClient,
    caseId: string,
    result: {
      id: string;
      sourceName: string;
      sourceUrl: string;
      confidenceScore: number;
      extractedEntities: unknown;
      search?: {
        name?: string | null;
        phoneNumber?: string | null;
        email?: string | null;
        username?: string | null;
        vehicleNumber?: string | null;
        alias?: string | null;
        location?: string | null;
      };
    }
  ) {
    const values = [
      ...entityInputs("PERSON", [result.search?.name, result.search?.username, result.search?.alias]),
      ...entityInputs("PHONE", [result.search?.phoneNumber]),
      ...entityInputs("EMAIL", [result.search?.email]),
      ...entityInputs("VEHICLE", [result.search?.vehicleNumber]),
      ...entityInputs("ADDRESS", [result.search?.location]),
      ...entitiesFromExtraction(result.extractedEntities)
    ];
    const unique = new Map(values.filter((item) => item.value).map((item) => [`${item.entityType}:${item.value.toLowerCase()}`, item]));
    for (const item of unique.values()) {
      const entity = await tx.intelligenceEntity.upsert({
        where: { entityType_value: { entityType: item.entityType, value: item.value } },
        create: {
          entityType: item.entityType,
          value: item.value,
          label: item.label,
          confidenceScore: result.confidenceScore,
          metadata: {
            source: "public_intelligence",
            sourceName: result.sourceName,
            sourceUrl: result.sourceUrl
          }
        },
        update: {
          confidenceScore: Math.max(result.confidenceScore, 0.5),
          metadata: {
            source: "public_intelligence",
            sourceName: result.sourceName,
            sourceUrl: result.sourceUrl
          }
        }
      });
      await tx.entityLink.upsert({
        where: {
          entityId_caseId_linkReason_sourceId: {
            entityId: entity.id,
            caseId,
            linkReason: "APPROVED_PUBLIC_INTELLIGENCE",
            sourceId: result.id
          }
        },
        create: {
          entityId: entity.id,
          caseId,
          linkReason: "APPROVED_PUBLIC_INTELLIGENCE",
          edgeType: "PUBLIC_REFERENCE",
          sourceTable: "public_intelligence_results",
          sourceId: result.id
        },
        update: {}
      });
    }
  }
}

function normalizePhone(value: string) {
  return value.replace(/[\s\-().+]/g, "").toLowerCase();
}

function entityInputs(entityType: IntelligenceEntityType, values: Array<string | null | undefined>) {
  return values
    .filter((value): value is string => Boolean(value?.trim()))
    .map((value) => ({ entityType, value: value.trim(), label: value.trim() }));
}

function entitiesFromExtraction(extractedEntities: unknown) {
  const record = extractedEntities && typeof extractedEntities === "object" ? (extractedEntities as Record<string, unknown>) : {};
  return [
    ...entityInputs("PERSON", valuesFor(record, ["names", "name", "aliases", "alias", "usernames", "username"])),
    ...entityInputs("PHONE", valuesFor(record, ["phones", "phone", "phoneNumbers", "phoneNumber"])),
    ...entityInputs("EMAIL", valuesFor(record, ["emails", "email"])),
    ...entityInputs("VEHICLE", valuesFor(record, ["vehicles", "vehicle", "vehicleNumbers", "vehicleNumber"])),
    ...entityInputs("ADDRESS", valuesFor(record, ["locations", "location", "addresses", "address"]))
  ];
}

function valuesFor(record: Record<string, unknown>, keys: string[]) {
  return keys.flatMap((key) => {
    const value = record[key];
    if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
    return typeof value === "string" ? [value] : [];
  });
}

function extractEntityValues(values: unknown[], keys: string[]) {
  return values.flatMap((value) => valuesFor(value && typeof value === "object" ? (value as Record<string, unknown>) : {}, keys));
}

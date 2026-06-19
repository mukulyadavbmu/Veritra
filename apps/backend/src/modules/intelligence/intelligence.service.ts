import type { Prisma } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import { domainEvents } from "../../domain/domain-event.service.js";
import { AppError } from "../../errors/app-error.js";
import { caseAccess } from "../../security/case-access.service.js";
import { paginated, parsePagination } from "../../utils/pagination.js";
import type { DbClient } from "../cases/case.repository.js";
import { extractEntities } from "./intelligence.entity-extractor.js";
import { buildGraphData } from "./intelligence.graph.js";
import { IntelligenceRepository } from "./intelligence.repository.js";
import { computeAllSimilarities } from "./intelligence.similarity.js";

type ActorContext = {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
};

export class IntelligenceService {
  constructor(private readonly repository = new IntelligenceRepository()) {}

  // ================================================================
  // Build intelligence — main orchestrator
  // ================================================================

  async buildIntelligenceForCase(publicCaseId: string, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const caseRecord = await this.requireCaseWithData(tx, publicCaseId);

      // 1. Build similarity index entry
      const location = caseRecord.location as {
        city?: string;
        state?: string;
      } | null;
      const evidenceTypes = caseRecord.evidence.map(
        (e: { evidenceType: string }) => e.evidenceType
      );
      const suspectNames = caseRecord.suspects.map((s: { fullName: string }) =>
        s.fullName.toLowerCase()
      );
      const suspectPhones = caseRecord.suspects
        .filter((s: { phone?: string | null }) => s.phone)
        .map((s: { phone?: string | null }) =>
          s.phone!.replace(/[\s\-().]/g, "")
        );
      const keywords = this.extractKeywords(caseRecord);

      const index = await this.repository.upsertSimilarityIndex(
        caseRecord.id,
        {
          crimeType: caseRecord.crimeType,
          keywords,
          locationCity: location?.city,
          locationState: location?.state,
          evidenceTypes,
          suspectNames,
          suspectPhones,
          caseDate: caseRecord.createdAt
        },
        tx
      );

      // 2. Compute similarity against all cases
      const allIndexes = await this.repository.findAllSimilarityIndexes(tx);
      const currentIndex = allIndexes.find((i) => i.id === index.id);
      let similarityCount = 0;

      if (currentIndex) {
        const results = computeAllSimilarities(currentIndex, allIndexes);
        similarityCount = results.length;

        await this.repository.saveSimilarityResults(
          results.map((r) => ({
            sourceCaseId: r.sourceCaseId,
            targetCaseId: r.targetCaseId,
            similarityScore: r.similarityScore,
            factors: r.factors as unknown as Prisma.InputJsonValue
          })),
          tx
        );
      }

      // 3. Extract and persist entities + links
      const extracted = extractEntities({
        suspects: caseRecord.suspects,
        witnesses: caseRecord.witnesses,
        victims: caseRecord.victims,
        evidence: caseRecord.evidence
      });

      for (const ent of extracted) {
        const entity = await this.repository.upsertEntity(
          ent.entityType,
          ent.value,
          ent.label,
          ent.confidenceScore,
          undefined,
          tx
        );
        await this.repository.createEntityLink(
          {
            entityId: entity.id,
            caseId: caseRecord.id,
            linkReason: ent.linkReason,
            edgeType: ent.edgeType,
            sourceTable: ent.sourceTable,
            sourceId: ent.sourceId
          },
          tx
        );
      }

      // 4. Build + cache graph snapshot (24h TTL)
      const entityLinks = await this.repository.getLinkedEntitiesForCase(
        caseRecord.id,
        tx
      );
      const graphData = buildGraphData(
        {
          id: caseRecord.id,
          caseId: caseRecord.caseId,
          title: caseRecord.title,
          crimeType: caseRecord.crimeType
        },
        entityLinks
      );
      await this.repository.upsertGraphSnapshot(
        caseRecord.id,
        {
          nodesJson: graphData.nodes as unknown as Prisma.InputJsonValue,
          edgesJson: graphData.edges as unknown as Prisma.InputJsonValue,
          nodeCount: graphData.nodes.length,
          edgeCount: graphData.edges.length,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
        },
        tx
      );

      // 5. Auto-generate recommendations (placeholder logic)
      if (similarityCount > 0) {
        await this.repository.createRecommendation(
          {
            caseId: caseRecord.id,
            title: `${similarityCount} similar case(s) detected`,
            description:
              "Review similar cases for potential cross-case connections.",
            category: "SIMILAR_CASE",
            priority: similarityCount >= 3 ? "HIGH" : "MEDIUM"
          },
          tx
        );
      }

      // 6. Timeline + audit events
      await domainEvents.createTimeline(tx, {
        caseId: caseRecord.id,
        eventType: "SIMILAR_CASES_GENERATED",
        title: "Intelligence analysis completed",
        actorId: actor.userId,
        metadata: {
          similarCasesFound: similarityCount,
          entitiesExtracted: extracted.length,
          graphNodes: graphData.nodes.length,
          graphEdges: graphData.edges.length
        }
      });

      await domainEvents.createAudit(tx, {
        actionType: "SIMILAR_CASES_GENERATED",
        targetEntity: "CaseSimilarityIndex",
        targetId: index.id,
        actor,
        caseId: caseRecord.id,
        metadata: {
          entitiesExtracted: extracted.length,
          similarCasesFound: similarityCount
        }
      });

      return {
        caseId: publicCaseId,
        similarCasesFound: similarityCount,
        entitiesExtracted: extracted.length,
        graphNodes: graphData.nodes.length,
        graphEdges: graphData.edges.length
      };
    });
  }

  // ================================================================
  // Query methods
  // ================================================================

  async getSimilarCases(publicCaseId: string) {
    const caseRecord = await this.requireCaseInternal(publicCaseId);
    const index = await this.repository.findSimilarityIndexByCaseId(
      caseRecord.id
    );

    if (!index) {
      return { built: false, results: [] };
    }

    const results = await this.repository.getSimilarityResults(caseRecord.id);
    return { built: true, results };
  }

  async getCaseLinks(publicCaseId: string) {
    const caseRecord = await this.requireCaseInternal(publicCaseId);
    return this.repository.getLinkedEntitiesForCase(caseRecord.id);
  }

  async getEntityById(entityId: string) {
    const entity = await this.repository.getEntityById(entityId);
    if (!entity) {
      throw new AppError(404, "ENTITY_NOT_FOUND", "Intelligence entity not found.");
    }
    return entity;
  }

  async listEntities(user: Express.User, query: unknown) {
    const pagination = parsePagination(query, ["createdAt", "updatedAt", "entityType", "value"], "createdAt");
    const result = await this.repository.listEntities(caseAccess.caseScopeWhere(user), pagination);
    return paginated(result.data, result.total, pagination);
  }

  async getGraphForCase(publicCaseId: string) {
    const caseRecord = await this.requireCaseInternal(publicCaseId);

    // Return cached snapshot if valid
    const cached = await this.repository.getGraphSnapshot(caseRecord.id);
    if (cached && cached.expiresAt > new Date()) {
      return {
        cached: true,
        builtAt: cached.builtAt,
        expiresAt: cached.expiresAt,
        nodes: cached.nodesJson,
        edges: cached.edgesJson,
        nodeCount: cached.nodeCount,
        edgeCount: cached.edgeCount
      };
    }

    // Build fresh (no cache or stale)
    const entityLinks = await this.repository.getLinkedEntitiesForCase(
      caseRecord.id
    );
    const graphData = buildGraphData(
      {
        id: caseRecord.id,
        caseId: caseRecord.caseId,
        title: caseRecord.title,
        crimeType: caseRecord.crimeType
      },
      entityLinks
    );

    return {
      cached: false,
      builtAt: new Date(),
      expiresAt: null,
      nodes: graphData.nodes,
      edges: graphData.edges,
      nodeCount: graphData.nodes.length,
      edgeCount: graphData.edges.length
    };
  }

  async getRecommendations(publicCaseId: string) {
    const caseRecord = await this.requireCaseInternal(publicCaseId);
    return this.repository.getRecommendations(caseRecord.id);
  }

  // ================================================================
  // Private helpers
  // ================================================================

  private extractKeywords(caseRecord: {
    title: string;
    description?: string | null;
    crimeType: string;
    notes: Array<{ title?: string | null; body: string }>;
  }): string[] {
    const stopWords = new Set([
      "the", "a", "an", "is", "in", "on", "at", "to", "of", "and", "or",
      "was", "were", "for", "with", "that", "this", "are", "be", "been",
      "has", "had", "have", "not", "by", "from", "as", "it", "its", "but",
      "they", "he", "she", "we", "you", "i", "my", "his", "her", "their"
    ]);

    const text = [
      caseRecord.title,
      caseRecord.description,
      caseRecord.crimeType,
      ...caseRecord.notes.map((n) => `${n.title ?? ""} ${n.body}`)
    ]
      .filter(Boolean)
      .join(" ");

    return [
      ...new Set(
        text
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length > 2 && !stopWords.has(w))
      )
    ].slice(0, 100);
  }

  private async requireCaseInternal(publicCaseId: string) {
    const found = await prisma.case.findUnique({
      where: { caseId: publicCaseId }
    });
    if (!found) throw new AppError(404, "CASE_NOT_FOUND", "Case not found.");
    return found;
  }

  private async requireCaseWithData(tx: DbClient, publicCaseId: string) {
    const found = await tx.case.findUnique({
      where: { caseId: publicCaseId },
      include: {
        suspects: true,
        witnesses: true,
        victims: true,
        evidence: {
          select: {
            id: true,
            evidenceId: true,
            title: true,
            evidenceType: true
          }
        },
        notes: { select: { title: true, body: true } }
      }
    });
    if (!found) throw new AppError(404, "CASE_NOT_FOUND", "Case not found.");
    return found;
  }
}

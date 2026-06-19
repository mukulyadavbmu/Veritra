import { createHash } from "node:crypto";
import type { AuditActionType, MissingPersonLeadStatus, MissingPersonStatus, Prisma, TimelineEventType } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import { domainEvents } from "../../domain/domain-event.service.js";
import { AppError } from "../../errors/app-error.js";
import { caseAccess } from "../../security/case-access.service.js";
import { LocalStorageProvider } from "../../storage/local-storage-provider.js";
import type { StorageProvider } from "../../storage/storage-provider.js";
import { buildEvidenceId } from "../../utils/evidence-id.js";
import { paginated, parsePagination } from "../../utils/pagination.js";
import type { DbClient } from "../cases/case.repository.js";
import { MissingPersonRepository } from "./missing-person.repository.js";

type ActorContext = { userId?: string; ipAddress?: string; userAgent?: string };
type PortalContext = { id: string; caseId: string; email?: string };

export class MissingPersonService {
  constructor(
    private readonly repository = new MissingPersonRepository(),
    private readonly storage: StorageProvider = new LocalStorageProvider()
  ) {}

  async list(user: Express.User, query: unknown) {
    const pagination = parsePagination(query, ["createdAt", "fullName", "lastSeenAt", "status"], "createdAt");
    const result = await this.repository.list({ case: caseAccess.caseScopeWhere(user) }, pagination);
    return paginated(result.data, result.total, pagination);
  }

  async listByCase(caseId: string, user: Express.User, query: unknown) {
    await caseAccess.assertCanAccessPublicCaseId(caseId, user);
    const pagination = parsePagination(query, ["createdAt", "fullName", "lastSeenAt", "status"], "createdAt");
    const result = await this.repository.listByCase(caseId, pagination);
    return paginated(result.data, result.total, pagination);
  }

  async get(id: string) {
    const found = await this.repository.findById(id);
    if (!found) throw new AppError(404, "MISSING_PERSON_NOT_FOUND", "Missing person was not found.");
    return found;
  }

  async create(input: {
    caseId: string;
    fullName: string;
    age?: number;
    gender?: string;
    photoUrl?: string;
    lastKnownLocation: Prisma.InputJsonValue;
    lastSeenAt: string;
    physicalDescription?: string;
    clothingDescription?: string;
  }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      if (!actor.userId) throw new AppError(401, "AUTH_REQUIRED", "Authenticated officer is required.");
      const foundCase = await tx.case.findUnique({ where: { caseId: input.caseId } });
      if (!foundCase) throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");
      const person = await tx.missingPerson.create({
        data: {
          caseId: foundCase.id,
          fullName: input.fullName,
          age: input.age,
          gender: input.gender,
          photoUrl: input.photoUrl,
          lastKnownLocation: input.lastKnownLocation,
          lastSeenAt: new Date(input.lastSeenAt),
          physicalDescription: input.physicalDescription,
          clothingDescription: input.clothingDescription,
          createdById: actor.userId
        }
      });
      await this.linkIntelligenceEntity(tx, person.id, foundCase.id, person.fullName);
      await this.writeTimeline(tx, foundCase.id, "MISSING_PERSON_REGISTERED", "Missing person registered", actor.userId, { missingPersonId: person.id, fullName: person.fullName });
      await this.writeAudit(tx, "MISSING_PERSON_REGISTERED", "MissingPerson", person.id, actor, foundCase.id);
      return this.repository.findById(person.id, tx);
    });
  }

  async update(id: string, input: {
    fullName?: string;
    age?: number;
    gender?: string;
    photoUrl?: string;
    lastKnownLocation?: Prisma.InputJsonValue;
    lastSeenAt?: string;
    physicalDescription?: string;
    clothingDescription?: string;
    status?: MissingPersonStatus;
  }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const existing = await this.requireMissingPerson(tx, id);
      const locatedNow = input.status === "LOCATED" && existing.status !== "LOCATED";
      const updated = await tx.missingPerson.update({
        where: { id },
        data: {
          fullName: input.fullName,
          age: input.age,
          gender: input.gender,
          photoUrl: input.photoUrl,
          lastKnownLocation: input.lastKnownLocation,
          lastSeenAt: input.lastSeenAt ? new Date(input.lastSeenAt) : undefined,
          physicalDescription: input.physicalDescription,
          clothingDescription: input.clothingDescription,
          status: input.status
        }
      });
      if (locatedNow) {
        await this.writeTimeline(tx, existing.caseId, "MISSING_PERSON_LOCATED", "Missing person located", actor.userId, { missingPersonId: id });
        await this.writeAudit(tx, "MISSING_PERSON_LOCATED", "MissingPerson", id, actor, existing.caseId);
      }
      return this.repository.findById(updated.id, tx);
    });
  }

  async addLead(id: string, input: { submittedBy: string; source: string; description: string; confidence: number }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const person = await this.requireMissingPerson(tx, id);
      const lead = await tx.missingPersonLead.create({ data: { missingPersonId: id, ...input } });
      await this.writeTimeline(tx, person.caseId, "LEAD_SUBMITTED", "Missing person lead submitted", actor.userId, { missingPersonId: id, leadId: lead.id });
      await this.writeAudit(tx, "LEAD_SUBMITTED", "MissingPersonLead", lead.id, actor, person.caseId);
      return lead;
    });
  }

  async updateLead(id: string, leadId: string, input: { confidence?: number; status?: MissingPersonLeadStatus }) {
    await this.requireMissingPerson(prisma, id);
    const lead = await prisma.missingPersonLead.findFirst({ where: { id: leadId, missingPersonId: id } });
    if (!lead) throw new AppError(404, "LEAD_NOT_FOUND", "Lead was not found.");
    return prisma.missingPersonLead.update({ where: { id: leadId }, data: input });
  }

  async addSighting(id: string, input: { latitude: number; longitude: number; locationDescription: string; sightedAt: string; reportedBy: string; notes?: string }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const person = await this.requireMissingPerson(tx, id);
      const sighting = await tx.missingPersonSighting.create({
        data: { missingPersonId: id, ...input, sightedAt: new Date(input.sightedAt) }
      });
      await this.writeTimeline(tx, person.caseId, "SIGHTING_REPORTED", "Missing person sighting reported", actor.userId, { missingPersonId: id, sightingId: sighting.id });
      await this.writeAudit(tx, "SIGHTING_REPORTED", "MissingPersonSighting", sighting.id, actor, person.caseId);
      return sighting;
    });
  }

  async attachLeadEvidence(id: string, leadId: string, file: Express.Multer.File | undefined, actor: ActorContext) {
    if (!file) throw new AppError(400, "FILE_REQUIRED", "A file is required.");
    return prisma.$transaction(async (tx) => {
      const person = await this.requireMissingPerson(tx, id);
      const lead = await tx.missingPersonLead.findFirst({ where: { id: leadId, missingPersonId: id } });
      if (!lead) throw new AppError(404, "LEAD_NOT_FOUND", "Lead was not found.");
      const officerId = await this.pickCaseOfficer(tx, person.caseId);
      const sequence = await tx.evidenceSequence.upsert({ where: { id: 1 }, create: { id: 1, lastValue: 1 }, update: { lastValue: { increment: 1 } } });
      const evidenceId = buildEvidenceId(sequence.lastValue);
      const evidence = await tx.evidence.create({
        data: {
          caseId: person.caseId,
          evidenceId,
          title: `Missing person lead attachment - ${person.fullName}`,
          description: lead.description,
          evidenceType: this.fileEvidenceType(file.mimetype),
          status: "COLLECTED",
          collectionTime: new Date(),
          collectionOfficerId: officerId,
          currentHolderId: officerId,
          storageLocation: "Missing person lead attachment"
        }
      });
      const stored = await this.storage.save({ buffer: file.buffer, originalFilename: file.originalname, evidenceId });
      const hashValue = createHash("sha256").update(file.buffer).digest("hex");
      const evidenceFile = await tx.evidenceFile.create({
        data: { evidenceId: evidence.id, mimeType: file.mimetype, fileSize: file.size || stored.size, originalFilename: file.originalname, storagePath: stored.storagePath }
      });
      await tx.evidenceHash.create({
        data: { evidenceId: evidence.id, fileId: evidenceFile.id, hashValue, integrityStatus: "VERIFIED", authenticityStatus: "ORIGINAL", metadata: { source: "MISSING_PERSON_LEAD", leadId } }
      });
      return tx.missingPersonLead.update({ where: { id: leadId }, data: { evidenceFileId: evidenceFile.id }, include: { evidenceFile: true } });
    });
  }

  async portalList(portal: PortalContext) {
    return prisma.missingPerson.findMany({
      where: { caseId: portal.caseId },
      select: { id: true, fullName: true, age: true, gender: true, photoUrl: true, status: true, lastSeenAt: true, lastKnownLocation: true },
      orderBy: { createdAt: "desc" }
    });
  }

  async portalLead(portal: PortalContext, id: string, input: { source: string; description: string; confidence: number }) {
    await this.ensurePortalCanAccess(portal, id);
    return this.addLead(id, { ...input, submittedBy: portal.email ?? portal.id }, { userId: undefined });
  }

  async portalSighting(portal: PortalContext, id: string, input: { latitude: number; longitude: number; locationDescription: string; sightedAt: string; notes?: string }) {
    await this.ensurePortalCanAccess(portal, id);
    return this.addSighting(id, { ...input, reportedBy: portal.email ?? portal.id }, { userId: undefined });
  }

  private async ensurePortalCanAccess(portal: PortalContext, id: string) {
    const person = await prisma.missingPerson.findFirst({ where: { id, caseId: portal.caseId } });
    if (!person) throw new AppError(404, "MISSING_PERSON_NOT_FOUND", "Missing person was not found for this portal case.");
  }

  private async requireMissingPerson(db: DbClient, id: string) {
    const person = await this.repository.findInternalById(id, db);
    if (!person) throw new AppError(404, "MISSING_PERSON_NOT_FOUND", "Missing person was not found.");
    return person;
  }

  private async pickCaseOfficer(tx: DbClient, caseInternalId: string) {
    const assignment = await tx.caseAssignment.findFirst({ where: { caseId: caseInternalId, status: "ACTIVE" }, orderBy: { assignedAt: "asc" } });
    if (assignment) return assignment.userId;
    const foundCase = await tx.case.findUnique({ where: { id: caseInternalId } });
    if (!foundCase) throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");
    return foundCase.createdById;
  }

  private fileEvidenceType(mimeType: string) {
    if (mimeType.startsWith("image/")) return "IMAGE" as const;
    if (mimeType.startsWith("video/")) return "VIDEO" as const;
    return "DOCUMENT" as const;
  }

  private async linkIntelligenceEntity(tx: DbClient, sourceId: string, caseId: string, fullName: string) {
    const entity = await tx.intelligenceEntity.upsert({
      where: { entityType_value: { entityType: "PERSON", value: fullName.trim().toLowerCase() } },
      create: { entityType: "PERSON", value: fullName.trim().toLowerCase(), label: fullName, confidenceScore: 0.95, metadata: { source: "MISSING_PERSON" } },
      update: { label: fullName }
    });
    await tx.entityLink.upsert({
      where: { entityId_caseId_linkReason_sourceId: { entityId: entity.id, caseId, linkReason: "missing_person", sourceId } },
      create: { entityId: entity.id, caseId, linkReason: "missing_person", edgeType: "MISSING_FROM", sourceTable: "missing_persons", sourceId },
      update: {}
    });
  }

  private writeTimeline(tx: DbClient, caseInternalId: string, eventType: TimelineEventType, title: string, actorId?: string, metadata?: Prisma.InputJsonValue) {
    return domainEvents.createTimeline(tx, { caseId: caseInternalId, eventType, title, actorId, metadata });
  }

  private writeAudit(tx: DbClient, actionType: AuditActionType, targetEntity: string, targetId: string | undefined, actor: ActorContext, caseInternalId?: string) {
    return domainEvents.createAudit(tx, { actionType, targetEntity, targetId, actor, caseId: caseInternalId });
  }
}

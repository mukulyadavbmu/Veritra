import { createHash } from "node:crypto";
import type {
  AuditActionType,
  EvidenceStatus,
  EvidenceType,
  Prisma,
  TimelineEventType
} from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import { domainEvents } from "../../domain/domain-event.service.js";
import { AppError } from "../../errors/app-error.js";
import { caseAccess } from "../../security/case-access.service.js";
import { LocalStorageProvider } from "../../storage/local-storage-provider.js";
import type { StorageProvider } from "../../storage/storage-provider.js";
import { buildEvidenceBarcode, buildEvidenceQrCode } from "../../utils/evidence-codes.js";
import { buildEvidenceId } from "../../utils/evidence-id.js";
import { extractFileMetadata } from "../../utils/file-metadata.js";
import { paginated, parsePagination } from "../../utils/pagination.js";
import { EvidenceRepository } from "./evidence.repository.js";
import type { DbClient } from "../cases/case.repository.js";

type ActorContext = {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
};

export class EvidenceService {
  constructor(
    private readonly repository = new EvidenceRepository(),
    private readonly storage: StorageProvider = new LocalStorageProvider()
  ) {}

  async search(filters: { caseId?: string; q?: string; evidenceType?: string; status?: string }, user: Express.User, query: unknown) {
    if (filters.caseId) await caseAccess.assertCanAccessPublicCaseId(filters.caseId, user);
    const pagination = parsePagination(query, ["createdAt", "evidenceId", "title", "evidenceType", "status"], "createdAt");
    const result = await this.repository.search(
      { ...filters, caseWhere: filters.caseId ? undefined : caseAccess.caseScopeWhere(user) },
      pagination
    );
    return paginated(result.data, result.total, pagination);
  }

  async listByCase(caseId: string, user: Express.User, query: unknown) {
    await caseAccess.assertCanAccessPublicCaseId(caseId, user);
    const pagination = parsePagination(query, ["createdAt", "evidenceId", "title", "evidenceType", "status"], "createdAt");
    const result = await this.repository.findByCaseId(caseId, pagination);
    return paginated(result.data, result.total, pagination);
  }

  async getDetails(evidenceId: string, user: Express.User) {
    const evidence = await this.requireEvidence(prisma, evidenceId);
    await caseAccess.assertCanAccessInternalCaseId(evidence.caseId, user);
    return this.repository.findByEvidenceId(evidenceId);
  }

  async createEvidence(
    input: {
      caseId: string;
      title: string;
      description?: string;
      evidenceType: EvidenceType;
      status: EvidenceStatus;
      collectionTime: string;
      collectionOfficerId: string;
      gpsLocation?: Prisma.InputJsonValue;
      currentHolderId: string;
      storageLocation?: string;
    },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const foundCase = await tx.case.findUnique({ where: { caseId: input.caseId } });
      if (!foundCase) {
        throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");
      }

      const sequence = await tx.evidenceSequence.upsert({
        where: { id: 1 },
        create: { id: 1, lastValue: 1 },
        update: { lastValue: { increment: 1 } }
      });
      const evidenceId = buildEvidenceId(sequence.lastValue);
      const qrCode = buildEvidenceQrCode(evidenceId);
      const barcode = buildEvidenceBarcode(evidenceId);
      const evidence = await tx.evidence.create({
        data: {
          caseId: foundCase.id,
          evidenceId,
          title: input.title,
          description: input.description,
          evidenceType: input.evidenceType,
          status: input.status,
          collectionTime: new Date(input.collectionTime),
          collectionOfficerId: input.collectionOfficerId,
          gpsLocation: input.gpsLocation,
          currentHolderId: input.currentHolderId,
          storageLocation: input.storageLocation,
          qrCode,
          barcode
        }
      });

      await this.writeTimeline(tx, foundCase.id, "EVIDENCE_CREATED", "Evidence record created", actor.userId, {
        evidenceId,
        title: evidence.title
      });
      await this.writeAudit(tx, "EVIDENCE_CREATED", "Evidence", evidence.id, actor, foundCase.id, {
        evidenceId
      });

      return this.repository.findByEvidenceId(evidenceId, tx);
    });
  }

  async updateEvidence(
    evidenceId: string,
    input: { title?: string; description?: string; status?: EvidenceStatus; storageLocation?: string },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const existing = await this.requireEvidence(tx, evidenceId);
      const updated = await tx.evidence.update({ where: { id: existing.id }, data: input });
      await this.writeAudit(tx, "EVIDENCE_UPDATED", "Evidence", existing.id, actor, existing.caseId, { evidenceId });
      return this.repository.findByEvidenceId(updated.evidenceId, tx);
    });
  }

  async uploadFile(
    evidenceId: string,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const evidence = await this.requireEvidence(tx, evidenceId);
      const stored = await this.storage.save({
        buffer: file.buffer,
        originalFilename: file.originalname,
        evidenceId
      });
      const hashValue = createHash("sha256").update(file.buffer).digest("hex");
      const duplicate = await tx.evidenceHash.findFirst({
        where: { hashValue },
        orderBy: { createdAt: "asc" }
      });

      const evidenceFile = await tx.evidenceFile.create({
        data: {
          evidenceId: evidence.id,
          mimeType: file.mimetype,
          fileSize: file.size || stored.size,
          originalFilename: file.originalname,
          storagePath: stored.storagePath,
          uploadedById: actor.userId,
          metadata: extractFileMetadata(file) as Prisma.InputJsonValue
        }
      });

      const metadata = extractFileMetadata(file);

      const hash = await tx.evidenceHash.create({
        data: {
          evidenceId: evidence.id,
          fileId: evidenceFile.id,
          hashValue,
          integrityStatus: "VERIFIED",
          authenticityStatus: duplicate ? "DUPLICATE" : "ORIGINAL",
          isDuplicate: Boolean(duplicate),
          duplicateOfHashId: duplicate?.id,
          metadata
        }
      });

      await this.writeTimeline(tx, evidence.caseId, "EVIDENCE_UPLOADED", "Evidence file uploaded", actor.userId, {
        evidenceId,
        fileId: evidenceFile.id,
        hashValue
      });
      await this.writeAudit(tx, "HASH_VERIFIED", "EvidenceHash", hash.id, actor, evidence.caseId, { evidenceId });
      await this.writeTimeline(tx, evidence.caseId, "HASH_VERIFIED", "Evidence hash verified", actor.userId, {
        evidenceId,
        hashValue
      });

      if (duplicate) {
        await this.writeTimeline(tx, evidence.caseId, "DUPLICATE_DETECTED", "Duplicate evidence file detected", actor.userId, {
          evidenceId,
          duplicateOfHashId: duplicate.id
        });
        await this.writeAudit(tx, "DUPLICATE_DETECTED", "EvidenceHash", hash.id, actor, evidence.caseId, {
          duplicateOfHashId: duplicate.id
        });
      }

      return {
        file: evidenceFile,
        verification: {
          verified: true,
          duplicateFound: Boolean(duplicate),
          metadataAvailable: true,
          integrityStatus: "VERIFIED",
          authenticityStatus: duplicate ? "DUPLICATE" : "ORIGINAL",
          hashValue
        }
      };
    });
  }

  async transferEvidence(
    evidenceId: string,
    input: { toOfficerId: string; reason: string; notes?: string },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const evidence = await this.requireEvidence(tx, evidenceId);
      const transfer = await tx.evidenceTransfer.create({
        data: {
          evidenceId: evidence.id,
          fromOfficerId: evidence.currentHolderId,
          toOfficerId: input.toOfficerId,
          reason: input.reason,
          notes: input.notes
        }
      });
      await tx.evidence.update({
        where: { id: evidence.id },
        data: { currentHolderId: input.toOfficerId }
      });
      await this.writeTimeline(tx, evidence.caseId, "EVIDENCE_TRANSFERRED", "Evidence custody transferred", actor.userId, {
        evidenceId,
        fromOfficerId: evidence.currentHolderId,
        toOfficerId: input.toOfficerId,
        reason: input.reason
      });
      await this.writeAudit(tx, "EVIDENCE_TRANSFERRED", "EvidenceTransfer", transfer.id, actor, evidence.caseId, {
        evidenceId
      });
      return transfer;
    });
  }

  private async requireEvidence(tx: DbClient, evidenceId: string) {
    const evidence = await this.repository.findInternalByEvidenceId(evidenceId, tx);
    if (!evidence) {
      throw new AppError(404, "EVIDENCE_NOT_FOUND", "Evidence was not found.");
    }
    return evidence;
  }

  private writeTimeline(
    tx: DbClient,
    caseInternalId: string,
    eventType: TimelineEventType,
    title: string,
    actorId?: string,
    metadata?: Prisma.InputJsonValue
  ) {
    return domainEvents.createTimeline(tx, {
      caseId: caseInternalId,
      eventType,
      title,
      actorId,
      metadata
    });
  }

  private writeAudit(
    tx: DbClient,
    actionType: AuditActionType,
    targetEntity: string,
    targetId: string | undefined,
    actor: ActorContext,
    caseInternalId?: string,
    metadata?: Prisma.InputJsonValue
  ) {
    return domainEvents.createAudit(tx, {
      actionType,
      targetEntity,
      targetId,
      actor,
      caseId: caseInternalId,
      metadata
    });
  }
}

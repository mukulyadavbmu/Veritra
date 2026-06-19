import { createHash } from "node:crypto";
import type {
  AuditActionType,
  CasePriority,
  CaseStatus,
  EvidenceType,
  Prisma,
  TaskStatus,
  TimelineEventType
} from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import { domainEvents } from "../../domain/domain-event.service.js";
import { AppError } from "../../errors/app-error.js";
import { caseAccess } from "../../security/case-access.service.js";
import { LocalStorageProvider } from "../../storage/local-storage-provider.js";
import type { StorageProvider } from "../../storage/storage-provider.js";
import { buildEvidenceBarcode, buildEvidenceQrCode } from "../../utils/evidence-codes.js";
import { buildCaseId } from "../../utils/case-id.js";
import { buildEvidenceId } from "../../utils/evidence-id.js";
import { buildFirNumber } from "../../utils/fir-number.js";
import { extractFileMetadata } from "../../utils/file-metadata.js";
import { paginated, parsePagination, type PaginationQuery } from "../../utils/pagination.js";
import { computeSimilarity, type SimilarityIndexRecord } from "../intelligence/intelligence.similarity.js";
import { CaseRepository, type DbClient } from "./case.repository.js";

type ActorContext = {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
};

export class CaseService {
  constructor(
    private readonly repository = new CaseRepository(),
    private readonly storage: StorageProvider = new LocalStorageProvider()
  ) {}

  async listCases(user: Express.User, query: unknown) {
    const pagination = parsePagination(query, ["caseId", "title", "status", "priority", "crimeType", "createdAt", "updatedAt"]);
    const result = await this.repository.findMany(caseAccess.caseScopeWhere(user), pagination);
    return paginated(result.data, result.total, pagination);
  }

  async getWorkspaceShell(caseId: string, user: Express.User) {
    await caseAccess.assertCanAccessPublicCaseId(caseId, user);
    return this.repository.findByPublicCaseId(caseId);
  }

  async listTimeline(caseId: string, user: Express.User, query: unknown) {
    await caseAccess.assertCanAccessPublicCaseId(caseId, user);
    const pagination = parsePagination(query, ["occurredAt", "createdAt", "eventType"], "occurredAt");
    const [data, total] = await this.repository.listTimeline(caseId, pagination, {
      q: typeof (query as { q?: unknown }).q === "string" ? (query as { q: string }).q : undefined,
      eventType: typeof (query as { eventType?: unknown }).eventType === "string" ? (query as { eventType: TimelineEventType }).eventType : undefined,
      actorId: typeof (query as { actorId?: unknown }).actorId === "string" ? (query as { actorId: string }).actorId : undefined
    });
    return paginated(data, total, pagination);
  }

  async exportTimeline(caseId: string, user: Express.User, format: "JSON" | "PDF", actor: ActorContext) {
    await caseAccess.assertCanAccessPublicCaseId(caseId, user);
    const workspace = await this.repository.findByPublicCaseId(caseId);
    if (!workspace) throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");
    const payload = workspace.timelineEvents.map((event) => ({
      eventType: event.eventType,
      title: event.title,
      description: event.description,
      occurredAt: event.occurredAt,
      actor: event.actor?.fullName
    }));

    await domainEvents.createAudit(prisma, {
      actionType: "TIMELINE_EXPORTED",
      targetEntity: "TimelineEvent",
      actor,
      caseId: workspace.id,
      metadata: { format, count: payload.length }
    });

    if (format === "JSON") {
      return {
        filename: `${caseId}-timeline.json`,
        contentType: "application/json",
        body: Buffer.from(JSON.stringify({ caseId, timeline: payload }, null, 2))
      };
    }
    return {
      filename: `${caseId}-timeline.pdf`,
      contentType: "application/pdf",
      body: buildSimplePdf(`Timeline Export ${caseId}`, payload.map((event) => `${event.occurredAt.toISOString()} - ${event.eventType} - ${event.title}`))
    };
  }

  async listAuditLogs(caseId: string, user: Express.User, query: unknown) {
    await caseAccess.assertCanAccessPublicCaseId(caseId, user);
    const pagination = parsePagination(query, ["createdAt", "actionType", "targetEntity"], "createdAt");
    const [data, total] = await this.repository.listAuditLogs(caseId, pagination);
    return paginated(data, total, pagination);
  }

  async createCase(
    input: {
      title: string;
      description?: string;
      crimeType: string;
      priority: CasePriority;
      status: CaseStatus;
      location: Prisma.InputJsonValue;
      complainantName?: string;
      complainantPhone?: string;
      complainantAddress?: string;
      assignedOfficerIds: string[];
    },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const year = new Date().getFullYear();
      const sequence = await tx.caseSequence.upsert({
        where: { year },
        create: { year, lastValue: 1 },
        update: { lastValue: { increment: 1 } }
      });
      const caseId = buildCaseId(year, sequence.lastValue);

      const created = await tx.case.create({
        data: {
          caseId,
          title: input.title,
          description: input.description,
          crimeType: input.crimeType,
          priority: input.priority,
          status: input.status,
          location: input.location,
          complainantName: input.complainantName,
          complainantPhone: input.complainantPhone,
          complainantAddress: input.complainantAddress,
          createdById: actor.userId
        }
      });

      await this.assignOfficers(tx, created.id, input.assignedOfficerIds, actor, false);
      await this.writeTimeline(tx, created.id, "CASE_CREATED", "Case created", actor.userId, {
        caseId,
        title: created.title
      });
      await this.writeAudit(tx, "CASE_CREATED", "Case", created.id, actor, created.id, {
        caseId,
        title: created.title
      });

      return this.repository.findByPublicCaseId(caseId, tx);
    });
  }

  async updateCase(
    publicCaseId: string,
    input: {
      title?: string;
      description?: string;
      crimeType?: string;
      priority?: CasePriority;
      status?: CaseStatus;
      location?: Prisma.InputJsonValue;
      complainantName?: string;
      complainantPhone?: string;
      complainantAddress?: string;
      assignedOfficerIds?: string[];
    },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const existing = await this.requireCase(tx, publicCaseId);
      const updated = await tx.case.update({
        where: { id: existing.id },
        data: {
          title: input.title,
          description: input.description,
          crimeType: input.crimeType,
          priority: input.priority,
          status: input.status,
          location: input.location,
          complainantName: input.complainantName,
          complainantPhone: input.complainantPhone,
          complainantAddress: input.complainantAddress
        }
      });

      if (input.status && input.status !== existing.status) {
        await this.writeTimeline(tx, existing.id, "STATUS_CHANGED", "Case status changed", actor.userId, {
          from: existing.status,
          to: input.status
        });
        await this.writeAudit(tx, "CASE_UPDATED", "Case", existing.id, actor, existing.id, {
          changed: "status",
          from: existing.status,
          to: input.status
        });
      } else {
        await this.writeAudit(tx, "CASE_UPDATED", "Case", existing.id, actor, existing.id, {
          caseId: publicCaseId
        });
      }

      if (input.assignedOfficerIds) {
        await this.assignOfficers(tx, existing.id, input.assignedOfficerIds, actor, true);
      }

      return this.repository.findByPublicCaseId(updated.caseId, tx);
    });
  }

  async detectDuplicateComplaints(input: {
    title: string;
    description?: string;
    complainantPhone?: string;
    complainantAddress?: string;
  }) {
    const candidates = await this.repository.findDuplicateCandidates(input);
    return candidates
      .map((candidate) => {
        const reasons: string[] = [];
        let score = 0;
        if (input.complainantPhone && candidate.complainantPhone && normalizePhone(input.complainantPhone) === normalizePhone(candidate.complainantPhone)) {
          score += 40;
          reasons.push("complainant phone matched");
        }
        if (input.complainantAddress && candidate.complainantAddress && textSimilarity(input.complainantAddress, candidate.complainantAddress) >= 0.72) {
          score += 25;
          reasons.push("complainant address is similar");
        }
        const titleScore = textSimilarity(input.title, candidate.title);
        if (titleScore >= 0.45) {
          score += Math.round(titleScore * 20);
          reasons.push("title is similar");
        }
        const descriptionScore = textSimilarity(input.description ?? "", candidate.description ?? "");
        if (descriptionScore >= 0.35) {
          score += Math.round(descriptionScore * 15);
          reasons.push("description is similar");
        }
        return {
          caseId: candidate.caseId,
          title: candidate.title,
          status: candidate.status,
          score: Math.min(score, 100),
          reasons
        };
      })
      .filter((candidate) => candidate.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }

  async suggestSimilarCases(input: {
    title: string;
    description?: string;
    crimeType: string;
    location?: { city?: string; state?: string };
  }) {
    const indexes = await this.repository.listSimilarityIndexes();
    const source: SimilarityIndexRecord = {
      id: "intake",
      caseId: "intake",
      crimeType: input.crimeType,
      keywords: extractKeywords([input.title, input.description, input.crimeType].filter(Boolean).join(" ")),
      locationCity: input.location?.city,
      locationState: input.location?.state,
      evidenceTypes: [],
      suspectNames: [],
      suspectPhones: [],
      caseDate: new Date(),
      case: { caseId: "INTAKE", title: input.title, status: "DRAFT", priority: "MEDIUM" }
    };
    return indexes
      .map((target) => ({ target, result: computeSimilarity(source, target) }))
      .filter(({ result }) => result.similarityScore > 0)
      .sort((a, b) => b.result.similarityScore - a.result.similarityScore)
      .slice(0, 10)
      .map(({ target, result }) => ({
        caseId: target.case.caseId,
        title: target.case.title,
        status: target.case.status,
        priority: target.case.priority,
        similarityScore: result.similarityScore,
        factors: result.factors
      }));
  }

  async createFirRecord(
    caseId: string,
    input: { firDate: string; station: string; filedBy: string },
    file: Express.Multer.File | undefined,
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      const year = new Date(input.firDate).getFullYear();
      const sequence = await tx.firSequence.upsert({
        where: { year },
        create: { year, lastValue: 1 },
        update: { lastValue: { increment: 1 } }
      });
      const firNumber = buildFirNumber(year, sequence.lastValue);
      const documentFileId = file
        ? await this.createEvidenceDocumentFile(tx, found.id, found.caseId, `FIR Document ${firNumber}`, "FIR_RECORD", file, actor)
        : undefined;
      const fir = await tx.firRecord.create({
        data: {
          caseId: found.id,
          firNumber,
          firDate: new Date(input.firDate),
          station: input.station,
          filedBy: input.filedBy,
          documentFileId
        }
      });
      if (found.status !== "FIR_REGISTERED") {
        await tx.case.update({ where: { id: found.id }, data: { status: "FIR_REGISTERED" } });
      }
      await this.writeTimeline(tx, found.id, "FIR_REGISTERED", "FIR registered", actor.userId, { firNumber });
      await this.writeAudit(tx, "FIR_CREATED", "FirRecord", fir.id, actor, found.id, { firNumber });
      return tx.firRecord.findUnique({ where: { id: fir.id }, include: { documentFile: true } });
    });
  }

  async listAttachments(caseId: string) {
    return this.withCase(caseId, (tx, found) =>
      tx.caseAttachment.findMany({
        where: { caseId: found.id },
        include: { documentFile: { include: { hash: true } } },
        orderBy: { uploadedAt: "desc" }
      })
    );
  }

  async addAttachment(caseId: string, input: { title: string; attachmentType: string }, file: Express.Multer.File, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      const documentFileId = await this.createEvidenceDocumentFile(tx, found.id, found.caseId, input.title, "CASE_ATTACHMENT", file, actor);
      const attachment = await tx.caseAttachment.create({
        data: {
          caseId: found.id,
          title: input.title,
          attachmentType: input.attachmentType,
          documentFileId,
          uploadedById: actor.userId
        },
        include: { documentFile: { include: { hash: true } } }
      });
      await this.writeTimeline(tx, found.id, "CASE_ATTACHMENT_ADDED", "Case attachment added", actor.userId, {
        attachmentId: attachment.id,
        title: attachment.title
      });
      await this.writeAudit(tx, "CASE_ATTACHMENT_ADDED", "CaseAttachment", attachment.id, actor, found.id);
      return attachment;
    });
  }

  async addManualTimelineEvent(
    caseId: string,
    input: { title: string; description?: string; occurredAt?: string; metadata?: Prisma.InputJsonValue },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      const event = await tx.timelineEvent.create({
        data: {
          caseId: found.id,
          eventType: "MANUAL_ENTRY",
          title: input.title,
          description: input.description,
          occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
          actorId: actor.userId,
          metadata: input.metadata
        }
      });
      await this.writeAudit(tx, "CASE_UPDATED", "TimelineEvent", event.id, actor, found.id, { manual: true });
      return event;
    });
  }

  listSuspects(caseId: string) {
    return this.withCase(caseId, (tx, found) =>
      tx.suspect.findMany({ where: { caseId: found.id }, orderBy: { createdAt: "desc" } })
    );
  }

  addSuspect(caseId: string, input: Prisma.SuspectUncheckedCreateInput, actor: ActorContext) {
    return this.createCaseEntity(caseId, "suspect", input, "SUSPECT_ADDED", "Suspect added", actor);
  }

  updateSuspect(caseId: string, id: string, input: Prisma.SuspectUncheckedUpdateInput, actor: ActorContext) {
    return this.updateCaseEntity(caseId, "suspect", id, input, actor);
  }

  listWitnesses(caseId: string) {
    return this.withCase(caseId, (tx, found) =>
      tx.witness.findMany({ where: { caseId: found.id }, orderBy: { createdAt: "desc" } })
    );
  }

  addWitness(caseId: string, input: Prisma.WitnessUncheckedCreateInput, actor: ActorContext) {
    return this.createCaseEntity(caseId, "witness", input, "WITNESS_ADDED", "Witness added", actor);
  }

  updateWitness(caseId: string, id: string, input: Prisma.WitnessUncheckedUpdateInput, actor: ActorContext) {
    return this.updateCaseEntity(caseId, "witness", id, input, actor);
  }

  listVictims(caseId: string) {
    return this.withCase(caseId, (tx, found) =>
      tx.victim.findMany({ where: { caseId: found.id }, orderBy: { createdAt: "desc" } })
    );
  }

  addVictim(caseId: string, input: Prisma.VictimUncheckedCreateInput, actor: ActorContext) {
    return this.createCaseEntity(caseId, "victim", input, "VICTIM_ADDED", "Victim added", actor);
  }

  updateVictim(caseId: string, id: string, input: Prisma.VictimUncheckedUpdateInput, actor: ActorContext) {
    return this.updateCaseEntity(caseId, "victim", id, input, actor);
  }

  listNotes(caseId: string) {
    return this.withCase(caseId, (tx, found) =>
      tx.caseNote.findMany({
        where: { caseId: found.id },
        orderBy: { createdAt: "desc" },
        include: { author: true }
      })
    );
  }

  addNote(caseId: string, input: { title?: string; body: string }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      const note = await tx.caseNote.create({
        data: { ...input, caseId: found.id, authorId: actor.userId }
      });
      await this.writeTimeline(tx, found.id, "NOTE_ADDED", "Note added", actor.userId, { noteId: note.id });
      await this.writeAudit(tx, "NOTE_ADDED", "CaseNote", note.id, actor, found.id);
      return note;
    });
  }

  updateNote(caseId: string, id: string, input: { title?: string; body?: string }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      await this.requireEntityBelongsToCase(tx, "caseNote", id, found.id);
      const note = await tx.caseNote.update({ where: { id }, data: input });
      await this.writeAudit(tx, "CASE_UPDATED", "CaseNote", id, actor, found.id);
      return note;
    });
  }

  listTasks(caseId: string) {
    return this.withCase(caseId, (tx, found) =>
      tx.task.findMany({
        where: { caseId: found.id },
        orderBy: { createdAt: "desc" },
        include: { assignedTo: true, createdBy: true }
      })
    );
  }

  createTask(
    caseId: string,
    input: {
      title: string;
      description?: string;
      priority: CasePriority;
      assignedToId?: string;
      dueAt?: string;
    },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      const task = await tx.task.create({
        data: {
          title: input.title,
          description: input.description,
          priority: input.priority,
          assignedToId: input.assignedToId,
          dueAt: input.dueAt ? new Date(input.dueAt) : undefined,
          caseId: found.id,
          createdById: actor.userId
        }
      });
      await this.writeTimeline(tx, found.id, "TASK_CREATED", "Task created", actor.userId, {
        taskId: task.id,
        title: task.title
      });
      await this.writeAudit(tx, "TASK_CREATED", "Task", task.id, actor, found.id);
      return task;
    });
  }

  updateTask(
    caseId: string,
    id: string,
    input: {
      title?: string;
      description?: string;
      status?: TaskStatus;
      priority?: CasePriority;
      assignedToId?: string | null;
      dueAt?: string | null;
    },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      const existing = await this.requireEntityBelongsToCase(tx, "task", id, found.id);
      const completedNow = input.status === "COMPLETED" && existing.status !== "COMPLETED";
      const task = await tx.task.update({
        where: { id },
        data: {
          title: input.title,
          description: input.description,
          status: input.status,
          priority: input.priority,
          assignedToId: input.assignedToId,
          dueAt: input.dueAt === undefined ? undefined : input.dueAt ? new Date(input.dueAt) : null,
          completedAt: completedNow ? new Date() : undefined
        }
      });

      if (completedNow) {
        await this.writeTimeline(tx, found.id, "TASK_COMPLETED", "Task completed", actor.userId, {
          taskId: task.id,
          title: task.title
        });
        await this.writeAudit(tx, "TASK_COMPLETED", "Task", task.id, actor, found.id);
      } else {
        await this.writeAudit(tx, "CASE_UPDATED", "Task", task.id, actor, found.id);
      }

      return task;
    });
  }

  private async assignOfficers(
    tx: DbClient,
    caseInternalId: string,
    officerIds: string[],
    actor: ActorContext,
    replaceExisting: boolean
  ) {
    if (replaceExisting) {
      await tx.caseAssignment.updateMany({
        where: { caseId: caseInternalId, status: "ACTIVE" },
        data: { status: "RELEASED", releasedAt: new Date() }
      });
    }

    for (const officerId of officerIds) {
      await tx.caseAssignment.upsert({
        where: {
          caseId_userId_roleOnCase: {
            caseId: caseInternalId,
            userId: officerId,
            roleOnCase: "ASSIGNED_OFFICER"
          }
        },
        create: {
          caseId: caseInternalId,
          userId: officerId,
          roleOnCase: "ASSIGNED_OFFICER"
        },
        update: {
          status: "ACTIVE",
          releasedAt: null
        }
      });
      await this.writeTimeline(tx, caseInternalId, "OFFICER_ASSIGNED", "Officer assigned", actor.userId, {
        officerId
      });
      await this.writeAudit(tx, "OFFICER_ASSIGNED", "CaseAssignment", officerId, actor, caseInternalId);
    }
  }

  private async createCaseEntity(
    caseId: string,
    entity: "suspect" | "witness" | "victim",
    input: Prisma.SuspectUncheckedCreateInput | Prisma.WitnessUncheckedCreateInput | Prisma.VictimUncheckedCreateInput,
    timelineType: TimelineEventType,
    title: string,
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      const data = { ...input, caseId: found.id };
      const created =
        entity === "suspect"
          ? await tx.suspect.create({ data: data as Prisma.SuspectUncheckedCreateInput })
          : entity === "witness"
            ? await tx.witness.create({ data: data as Prisma.WitnessUncheckedCreateInput })
            : await tx.victim.create({ data: data as Prisma.VictimUncheckedCreateInput });

      const auditAction = timelineType as unknown as AuditActionType;
      await this.writeTimeline(tx, found.id, timelineType, title, actor.userId, {
        entityId: created.id,
        fullName: created.fullName
      });
      await this.writeAudit(tx, auditAction, entity, created.id, actor, found.id);
      return created;
    });
  }

  private async updateCaseEntity(
    caseId: string,
    entity: "suspect" | "witness" | "victim",
    id: string,
    input: Prisma.SuspectUncheckedUpdateInput | Prisma.WitnessUncheckedUpdateInput | Prisma.VictimUncheckedUpdateInput,
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const found = await this.requireCase(tx, caseId);
      await this.requireEntityBelongsToCase(tx, entity, id, found.id);
      const updated =
        entity === "suspect"
          ? await tx.suspect.update({ where: { id }, data: input as Prisma.SuspectUncheckedUpdateInput })
          : entity === "witness"
            ? await tx.witness.update({ where: { id }, data: input as Prisma.WitnessUncheckedUpdateInput })
            : await tx.victim.update({ where: { id }, data: input as Prisma.VictimUncheckedUpdateInput });
      await this.writeAudit(tx, "CASE_UPDATED", entity, id, actor, found.id);
      return updated;
    });
  }

  private async withCase<T>(
    caseId: string,
    operation: (tx: typeof prisma, found: { id: string; caseId: string }) => Promise<T>
  ) {
    const found = await this.requireCase(prisma, caseId);
    return operation(prisma, found);
  }

  private async requireCase(db: DbClient, caseId: string) {
    const found = await this.repository.findInternalByPublicCaseId(caseId, db);
    if (!found) {
      throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");
    }
    return found;
  }

  private async requireEntityBelongsToCase(
    tx: DbClient,
    entity: "suspect" | "witness" | "victim" | "caseNote" | "task",
    id: string,
    caseInternalId: string
  ) {
    const model = tx[entity] as unknown as {
      findFirst(args: { where: { id: string; caseId: string } }): Promise<{ id: string; status?: TaskStatus } | null>;
    };
    const found = await model.findFirst({ where: { id, caseId: caseInternalId } });
    if (!found) {
      throw new AppError(404, "ENTITY_NOT_FOUND", "Requested case entity was not found.");
    }
    return found;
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

  private async createEvidenceDocumentFile(
    tx: DbClient,
    caseInternalId: string,
    publicCaseId: string,
    title: string,
    source: string,
    file: Express.Multer.File,
    actor: ActorContext
  ) {
    const sequence = await tx.evidenceSequence.upsert({
      where: { id: 1 },
      create: { id: 1, lastValue: 1 },
      update: { lastValue: { increment: 1 } }
    });
    const evidenceId = buildEvidenceId(sequence.lastValue);
    const evidenceType = file.mimetype.startsWith("image/")
      ? "IMAGE"
      : file.mimetype.startsWith("audio/")
        ? "AUDIO"
        : file.mimetype.startsWith("video/")
          ? "VIDEO"
          : "DOCUMENT";
    const evidence = await tx.evidence.create({
      data: {
        caseId: caseInternalId,
        evidenceId,
        title,
        description: `${source} file stored through Evidence Vault.`,
        evidenceType: evidenceType as EvidenceType,
        status: "COLLECTED",
        collectionTime: new Date(),
        collectionOfficerId: actor.userId,
        currentHolderId: actor.userId,
        storageLocation: source,
        qrCode: buildEvidenceQrCode(evidenceId),
        barcode: buildEvidenceBarcode(evidenceId)
      }
    });
    const stored = await this.storage.save({ buffer: file.buffer, originalFilename: file.originalname, evidenceId });
    const hashValue = createHash("sha256").update(file.buffer).digest("hex");
    const duplicate = await tx.evidenceHash.findFirst({ where: { hashValue }, orderBy: { createdAt: "asc" } });
    const metadata = extractFileMetadata(file);
    const evidenceFile = await tx.evidenceFile.create({
      data: {
        evidenceId: evidence.id,
        mimeType: file.mimetype,
        fileSize: file.size || stored.size,
        originalFilename: file.originalname,
        storagePath: stored.storagePath,
        uploadedById: actor.userId,
        metadata: metadata as Prisma.InputJsonValue
      }
    });
    await tx.evidenceHash.create({
      data: {
        evidenceId: evidence.id,
        fileId: evidenceFile.id,
        hashValue,
        integrityStatus: "VERIFIED",
        authenticityStatus: duplicate ? "DUPLICATE" : "ORIGINAL",
        isDuplicate: Boolean(duplicate),
        duplicateOfHashId: duplicate?.id,
        metadata: metadata as Prisma.InputJsonValue
      }
    });
    await this.writeTimeline(tx, caseInternalId, "EVIDENCE_CREATED", "Evidence record created", actor.userId, { evidenceId, source, publicCaseId });
    await this.writeTimeline(tx, caseInternalId, "EVIDENCE_UPLOADED", "Evidence file uploaded", actor.userId, { evidenceId, source });
    await this.writeAudit(tx, "EVIDENCE_CREATED", "Evidence", evidence.id, actor, caseInternalId, { evidenceId, source });
    return evidenceFile.id;
  }
}

function normalizePhone(value: string) {
  return value.replace(/[\s\-().+]/g, "").toLowerCase();
}

function textSimilarity(a: string, b: string) {
  const setA = new Set(extractKeywords(a));
  const setB = new Set(extractKeywords(b));
  if (!setA.size || !setB.size) return 0;
  const intersection = [...setA].filter((item) => setB.has(item)).length;
  const union = new Set([...setA, ...setB]).size;
  return intersection / union;
}

function extractKeywords(text: string) {
  const stopWords = new Set(["the", "and", "for", "with", "from", "that", "this", "was", "were", "are", "has", "have"]);
  return [
    ...new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((word) => word.length > 2 && !stopWords.has(word))
    )
  ];
}

function buildSimplePdf(title: string, lines: string[]) {
  const escapedLines = [title, "", ...lines].slice(0, 54).map((line, index) => `BT /F1 10 Tf 50 ${760 - index * 13} Td (${escapePdf(line.slice(0, 110))}) Tj ET`);
  const content = escapedLines.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content)} >> stream\n${content}\nendstream`
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf);
}

function escapePdf(value: string) {
  return value.replace(/[\\()]/g, "\\$&");
}

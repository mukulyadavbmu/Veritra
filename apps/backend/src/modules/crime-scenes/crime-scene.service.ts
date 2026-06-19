import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { AuditActionType, Prisma, TimelineEventType } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { LocalStorageProvider } from "../../storage/local-storage-provider.js";
import type { StorageProvider } from "../../storage/storage-provider.js";
import { buildEvidenceId } from "../../utils/evidence-id.js";
import type { DbClient } from "../cases/case.repository.js";
import { CrimeSceneRepository } from "./crime-scene.repository.js";
import { checklistTemplates, type ChecklistCrimeType } from "./crime-scene.templates.js";

type ActorContext = {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
};

export class CrimeSceneService {
  constructor(
    private readonly repository = new CrimeSceneRepository(),
    private readonly storage: StorageProvider = new LocalStorageProvider()
  ) {}

  listSessions() {
    return this.repository.list();
  }

  getSession(id: string) {
    return this.repository.findById(id);
  }

  async startSession(
    input: {
      caseId: string;
      officerId?: string;
      crimeType: ChecklistCrimeType;
      gpsLocation?: Prisma.InputJsonValue;
      notes?: string;
    },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const foundCase = await tx.case.findUnique({ where: { caseId: input.caseId } });
      if (!foundCase) throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");

      const officerId = input.officerId ?? actor.userId;
      const template = await tx.crimeSceneChecklist.upsert({
        where: { crimeType: input.crimeType },
        create: { crimeType: input.crimeType, title: `${input.crimeType} checklist` },
        update: {}
      });

      const session = await tx.crimeSceneSession.create({
        data: {
          caseId: foundCase.id,
          officerId,
          crimeType: input.crimeType,
          gpsLocation: input.gpsLocation,
          notes: input.notes,
          status: "STARTED"
        }
      });

      await tx.crimeSceneChecklistItem.createMany({
        data: checklistTemplates[input.crimeType].map((label, index) => ({
          checklistId: template.id,
          sessionId: session.id,
          label,
          sortOrder: index + 1
        }))
      });

      await this.writeTimeline(tx, foundCase.id, "CRIME_SCENE_STARTED", "Crime scene session started", actor.userId, {
        sessionId: session.id,
        crimeType: input.crimeType
      });
      await this.writeAudit(tx, "CRIME_SCENE_STARTED", "CrimeSceneSession", session.id, actor, foundCase.id);

      return this.repository.findById(session.id, tx);
    });
  }

  async updateNotes(id: string, input: { notes: string; status?: string }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const session = await this.requireSession(tx, id);
      await tx.crimeSceneSession.update({
        where: { id },
        data: { notes: input.notes, status: input.status as never }
      });
      await this.writeAudit(tx, "UPDATE", "CrimeSceneSession", id, actor, session.caseId);
      return this.repository.findById(id, tx);
    });
  }

  async updateChecklistItem(sessionId: string, itemId: string, isCompleted: boolean, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const session = await this.requireSession(tx, sessionId);
      const item = await tx.crimeSceneChecklistItem.update({
        where: { id: itemId },
        data: {
          isCompleted,
          completedAt: isCompleted ? new Date() : null
        }
      });
      const remaining = await tx.crimeSceneChecklistItem.count({
        where: { sessionId, isCompleted: false }
      });
      await tx.crimeSceneSession.update({
        where: { id: sessionId },
        data: { status: remaining === 0 ? "IN_PROGRESS" : "IN_PROGRESS" }
      });
      if (remaining === 0) {
        await this.writeTimeline(tx, session.caseId, "CHECKLIST_COMPLETED", "Crime scene checklist completed", actor.userId, {
          sessionId
        });
        await this.writeAudit(tx, "CHECKLIST_COMPLETED", "CrimeSceneSession", sessionId, actor, session.caseId);
      }
      return item;
    });
  }

  async uploadPhoto(
    sessionId: string,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    input: { gpsLocation?: Prisma.InputJsonValue; notes?: string },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const session = await this.requireSession(tx, sessionId);
      const stored = await this.storage.save({ buffer: file.buffer, originalFilename: file.originalname, evidenceId: sessionId });
      const photo = await tx.crimeScenePhoto.create({
        data: {
          sessionId,
          caseId: session.caseId,
          officerId: actor.userId,
          filename: file.originalname,
          storagePath: stored.storagePath,
          mimeType: file.mimetype,
          fileSize: file.size || stored.size,
          gpsLocation: input.gpsLocation,
          notes: input.notes
        }
      });
      await this.writeTimeline(tx, session.caseId, "PHOTO_CAPTURED", "Crime scene photo captured", actor.userId, {
        sessionId,
        photoId: photo.id
      });
      await this.writeAudit(tx, "PHOTO_CAPTURED", "CrimeScenePhoto", photo.id, actor, session.caseId);
      return photo;
    });
  }

  async uploadVoiceNote(
    sessionId: string,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    input: { duration?: number; notes?: string },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const session = await this.requireSession(tx, sessionId);
      const stored = await this.storage.save({ buffer: file.buffer, originalFilename: file.originalname, evidenceId: sessionId });
      const voiceNote = await tx.crimeSceneVoiceNote.create({
        data: {
          sessionId,
          caseId: session.caseId,
          officerId: actor.userId,
          filename: file.originalname,
          storagePath: stored.storagePath,
          mimeType: file.mimetype,
          fileSize: file.size || stored.size,
          duration: input.duration,
          notes: input.notes
        }
      });
      await this.writeTimeline(tx, session.caseId, "VOICE_NOTE_RECORDED", "Crime scene voice note recorded", actor.userId, {
        sessionId,
        voiceNoteId: voiceNote.id
      });
      await this.writeAudit(tx, "VOICE_NOTE_RECORDED", "CrimeSceneVoiceNote", voiceNote.id, actor, session.caseId);
      return voiceNote;
    });
  }

  async completeSession(id: string, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const session = await this.requireSession(tx, id);
      const updated = await tx.crimeSceneSession.update({
        where: { id },
        data: { status: "COMPLETED", completedAt: new Date() }
      });
      await this.writeTimeline(tx, session.caseId, "CRIME_SCENE_COMPLETED", "Crime scene session completed", actor.userId, {
        sessionId: id
      });
      await this.writeAudit(tx, "CRIME_SCENE_COMPLETED", "CrimeSceneSession", id, actor, session.caseId);
      return updated;
    });
  }

  async enqueueSync(input: { actionType: string; payload: Prisma.InputJsonValue }, actor: ActorContext) {
    return prisma.syncQueueItem.create({
      data: {
        userId: actor.userId,
        actionType: input.actionType,
        payload: input.payload
      }
    });
  }

  listSyncQueue(actor: ActorContext) {
    return prisma.syncQueueItem.findMany({
      where: { userId: actor.userId },
      orderBy: { createdAt: "desc" }
    });
  }

  convertObservationToEvidence(sessionId: string, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const session = await this.requireSession(tx, sessionId);
      if (!session.notes) throw new AppError(400, "NO_OBSERVATION_NOTES", "Session notes are required for conversion.");
      return this.createEvidenceFromSceneAsset(tx, {
        caseId: session.caseId,
        title: `Scene observations - ${session.crimeType}`,
        description: session.notes,
        evidenceType: "DOCUMENT",
        collectionOfficerId: actor.userId,
        currentHolderId: actor.userId,
        storageLocation: "Crime scene mobile observations",
        actor,
        sourceEntity: "CrimeSceneSession",
        sourceId: session.id
      });
    });
  }

  convertPhotoToEvidence(photoId: string, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const photo = await tx.crimeScenePhoto.findUnique({ where: { id: photoId }, include: { session: true } });
      if (!photo) throw new AppError(404, "PHOTO_NOT_FOUND", "Crime scene photo was not found.");
      const evidence = await this.createEvidenceFromSceneAsset(tx, {
        caseId: photo.caseId,
        title: `Crime scene photo - ${photo.filename}`,
        description: photo.notes,
        evidenceType: "IMAGE",
        collectionOfficerId: photo.officerId,
        currentHolderId: photo.officerId,
        storageLocation: "Crime scene mobile uploads",
        actor,
        sourceEntity: "CrimeScenePhoto",
        sourceId: photo.id,
        file: {
          path: photo.storagePath,
          filename: photo.filename,
          mimeType: photo.mimeType,
          fileSize: photo.fileSize
        }
      });
      await tx.crimeScenePhoto.update({ where: { id: photo.id }, data: { evidenceId: evidence.id } });
      return evidence;
    });
  }

  convertVoiceNoteToEvidence(voiceNoteId: string, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const voiceNote = await tx.crimeSceneVoiceNote.findUnique({ where: { id: voiceNoteId }, include: { session: true } });
      if (!voiceNote) throw new AppError(404, "VOICE_NOTE_NOT_FOUND", "Crime scene voice note was not found.");
      const evidence = await this.createEvidenceFromSceneAsset(tx, {
        caseId: voiceNote.caseId,
        title: `Crime scene voice note - ${voiceNote.filename}`,
        description: voiceNote.notes,
        evidenceType: "AUDIO",
        collectionOfficerId: voiceNote.officerId,
        currentHolderId: voiceNote.officerId,
        storageLocation: "Crime scene mobile uploads",
        actor,
        sourceEntity: "CrimeSceneVoiceNote",
        sourceId: voiceNote.id,
        file: {
          path: voiceNote.storagePath,
          filename: voiceNote.filename,
          mimeType: voiceNote.mimeType,
          fileSize: voiceNote.fileSize
        }
      });
      await tx.crimeSceneVoiceNote.update({ where: { id: voiceNote.id }, data: { evidenceId: evidence.id } });
      return evidence;
    });
  }

  private async createEvidenceFromSceneAsset(
    tx: DbClient,
    input: {
      caseId: string;
      title: string;
      description?: string | null;
      evidenceType: "DOCUMENT" | "IMAGE" | "AUDIO";
      collectionOfficerId: string;
      currentHolderId: string;
      storageLocation: string;
      actor: ActorContext;
      sourceEntity: string;
      sourceId: string;
      file?: { path: string; filename: string; mimeType: string; fileSize: number };
    }
  ) {
    const sequence = await tx.evidenceSequence.upsert({
      where: { id: 1 },
      create: { id: 1, lastValue: 1 },
      update: { lastValue: { increment: 1 } }
    });
    const evidenceId = buildEvidenceId(sequence.lastValue);
    const evidence = await tx.evidence.create({
      data: {
        caseId: input.caseId,
        evidenceId,
        title: input.title,
        description: input.description ?? undefined,
        evidenceType: input.evidenceType,
        status: "COLLECTED",
        collectionTime: new Date(),
        collectionOfficerId: input.collectionOfficerId,
        currentHolderId: input.currentHolderId,
        storageLocation: input.storageLocation
      }
    });

    if (input.file) {
      const bytes = await readFile(input.file.path);
      const hashValue = createHash("sha256").update(bytes).digest("hex");
      const duplicate = await tx.evidenceHash.findFirst({ where: { hashValue }, orderBy: { createdAt: "asc" } });
      const evidenceFile = await tx.evidenceFile.create({
        data: {
          evidenceId: evidence.id,
          mimeType: input.file.mimeType,
          fileSize: input.file.fileSize,
          originalFilename: input.file.filename,
          storagePath: input.file.path
        }
      });
      await tx.evidenceHash.create({
        data: {
          evidenceId: evidence.id,
          fileId: evidenceFile.id,
          hashValue,
          authenticityStatus: duplicate ? "DUPLICATE" : "ORIGINAL",
          isDuplicate: Boolean(duplicate),
          duplicateOfHashId: duplicate?.id,
          metadata: { sourceEntity: input.sourceEntity, sourceId: input.sourceId }
        }
      });
    }

    await this.writeTimeline(tx, input.caseId, "EVIDENCE_CREATED", "Evidence created from crime scene data", input.actor.userId, {
      evidenceId,
      sourceEntity: input.sourceEntity,
      sourceId: input.sourceId
    });
    await this.writeAudit(tx, "EVIDENCE_CREATED", "Evidence", evidence.id, input.actor, input.caseId, {
      sourceEntity: input.sourceEntity,
      sourceId: input.sourceId
    });
    return evidence;
  }

  private async requireSession(tx: DbClient, id: string) {
    const session = await tx.crimeSceneSession.findUnique({ where: { id } });
    if (!session) throw new AppError(404, "CRIME_SCENE_SESSION_NOT_FOUND", "Crime scene session was not found.");
    return session;
  }

  private writeTimeline(
    tx: DbClient,
    caseInternalId: string,
    eventType: TimelineEventType,
    title: string,
    actorId?: string,
    metadata?: Prisma.InputJsonValue
  ) {
    return tx.timelineEvent.create({ data: { caseId: caseInternalId, eventType, title, actorId, metadata } });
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
    return tx.auditLog.create({
      data: {
        actionType,
        userId: actor.userId,
        caseId: caseInternalId,
        targetEntity,
        targetId,
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        metadata
      }
    });
  }
}

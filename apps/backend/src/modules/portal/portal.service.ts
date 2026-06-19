import { randomBytes, createHash } from "node:crypto";
import type {
  AppointmentType,
  AuditActionType,
  NotificationType,
  Prisma,
  TimelineEventType
} from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import { AppError } from "../../errors/app-error.js";
import { LocalStorageProvider } from "../../storage/local-storage-provider.js";
import type { StorageProvider } from "../../storage/storage-provider.js";
import { buildEvidenceId } from "../../utils/evidence-id.js";
import { PortalRepository } from "./portal.repository.js";
import type { DbClient } from "../cases/case.repository.js";

type ActorContext = {
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
};

type PortalTokenContext = {
  id: string;
  caseId: string;
};

export class PortalService {
  constructor(
    private readonly repository = new PortalRepository(),
    private readonly storage: StorageProvider = new LocalStorageProvider()
  ) {}

  async login(token: string) {
    const access = await this.requireToken(token);
    await prisma.portalAccessToken.update({
      where: { id: access.id },
      data: { usedAt: access.usedAt ?? new Date() }
    });

    return {
      portalToken: token,
      user: this.serializePortalUser(access.portalUser),
      dashboard: this.buildDashboard(access.portalUser)
    };
  }

  async getDashboard(portal: PortalTokenContext) {
    const user = await this.requirePortalUser(portal.id);
    return this.buildDashboard(user);
  }

  listAppointments(portal: PortalTokenContext) {
    return this.repository.listAppointments(portal.id);
  }

  listNotifications(portal: PortalTokenContext) {
    return this.repository.listNotifications(portal.id);
  }

  listDocumentRequests(portal: PortalTokenContext) {
    return this.repository.listDocumentRequests(portal.id);
  }

  async markNotificationRead(portal: PortalTokenContext, id: string) {
    const found = await prisma.notification.findFirst({ where: { id, portalUserId: portal.id } });
    if (!found) throw new AppError(404, "NOTIFICATION_NOT_FOUND", "Notification was not found.");
    return prisma.notification.update({ where: { id }, data: { readAt: new Date() } });
  }

  async contactInvestigator(portal: PortalTokenContext, input: { subject: string; message: string }, actor: ActorContext) {
    const user = await this.requirePortalUser(portal.id);
    await prisma.auditLog.create({
      data: {
        actionType: "CREATE",
        userId: null,
        caseId: user.caseId,
        targetEntity: "PortalContact",
        targetId: user.id,
        ipAddress: actor.ipAddress,
        userAgent: actor.userAgent,
        metadata: {
          subject: input.subject,
          message: input.message,
          portalUserEmail: user.email
        }
      }
    });
    return { received: true };
  }

  async uploadDocument(portal: PortalTokenContext, requestId: string, file: Express.Multer.File | undefined, actor: ActorContext) {
    if (!file) throw new AppError(400, "FILE_REQUIRED", "A document file is required.");

    return prisma.$transaction(async (tx) => {
      const request = await tx.documentRequest.findFirst({
        where: { id: requestId, requestedFrom: portal.id },
        include: { case: true, portalUser: true }
      });
      if (!request) throw new AppError(404, "DOCUMENT_REQUEST_NOT_FOUND", "Document request was not found.");
      if (request.status === "CANCELLED") throw new AppError(400, "DOCUMENT_REQUEST_CANCELLED", "Document request is cancelled.");

      const officerId = await this.pickCaseOfficer(tx, request.caseId);
      const sequence = await tx.evidenceSequence.upsert({
        where: { id: 1 },
        create: { id: 1, lastValue: 1 },
        update: { lastValue: { increment: 1 } }
      });
      const evidenceId = buildEvidenceId(sequence.lastValue);
      const evidence = await tx.evidence.create({
        data: {
          caseId: request.caseId,
          evidenceId,
          title: `Portal document - ${request.title}`,
          description: request.description,
          evidenceType: "DOCUMENT",
          status: "COLLECTED",
          collectionTime: new Date(),
          collectionOfficerId: officerId,
          currentHolderId: officerId,
          storageLocation: "Victim/Witness portal upload"
        }
      });

      const stored = await this.storage.save({ buffer: file.buffer, originalFilename: file.originalname, evidenceId });
      const hashValue = createHash("sha256").update(file.buffer).digest("hex");
      const duplicate = await tx.evidenceHash.findFirst({ where: { hashValue }, orderBy: { createdAt: "asc" } });
      const evidenceFile = await tx.evidenceFile.create({
        data: {
          evidenceId: evidence.id,
          mimeType: file.mimetype,
          fileSize: file.size || stored.size,
          originalFilename: file.originalname,
          storagePath: stored.storagePath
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
          metadata: {
            source: "VICTIM_WITNESS_PORTAL",
            documentRequestId: request.id,
            originalFilename: file.originalname,
            mimeType: file.mimetype,
            fileSize: file.size || stored.size
          }
        }
      });

      const updated = await tx.documentRequest.update({
        where: { id: request.id },
        data: { status: "UPLOADED", uploadedFileId: evidenceFile.id },
        include: { uploadedFile: true }
      });

      await this.writeTimeline(tx, request.caseId, "DOCUMENT_UPLOADED", "Portal document uploaded", undefined, {
        portalUserId: portal.id,
        documentRequestId: request.id,
        evidenceId
      });
      await this.writeAudit(tx, "DOCUMENT_UPLOADED", "DocumentRequest", request.id, actor, request.caseId, {
        portalUserId: portal.id,
        evidenceId,
        uploadedFileId: evidenceFile.id
      });
      return updated;
    });
  }

  listCasePortalUsers(caseId: string) {
    return this.repository.listPortalUsersByCase(caseId);
  }

  async grantAccess(
    input: {
      caseId: string;
      linkedVictimId?: string;
      linkedWitnessId?: string;
      email: string;
      phone?: string;
      expiresAt?: string;
    },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const foundCase = await this.requireCase(tx, input.caseId);
      await this.validateParticipant(tx, foundCase.id, input.linkedVictimId, input.linkedWitnessId);
      const portalUser = await tx.portalUser.upsert({
        where: { caseId_email: { caseId: foundCase.id, email: input.email } },
        create: {
          caseId: foundCase.id,
          linkedVictimId: input.linkedVictimId,
          linkedWitnessId: input.linkedWitnessId,
          email: input.email,
          phone: input.phone,
          status: "ACTIVE"
        },
        update: {
          linkedVictimId: input.linkedVictimId,
          linkedWitnessId: input.linkedWitnessId,
          phone: input.phone,
          status: "ACTIVE"
        }
      });
      const token = randomBytes(32).toString("hex");
      const accessToken = await tx.portalAccessToken.create({
        data: {
          portalUserId: portalUser.id,
          token,
          expiresAt: input.expiresAt ? new Date(input.expiresAt) : new Date(Date.now() + 1000 * 60 * 60 * 24 * 14)
        }
      });
      await this.writeTimeline(tx, foundCase.id, "PORTAL_ACCESS_GRANTED", "Portal access granted", actor.userId, {
        portalUserId: portalUser.id,
        email: input.email
      });
      await this.writeAudit(tx, "PORTAL_ACCESS_GRANTED", "PortalUser", portalUser.id, actor, foundCase.id, {
        tokenId: accessToken.id
      });
      return { portalUser, accessToken };
    });
  }

  async revokeAccess(id: string, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.portalUser.findUnique({ where: { id } });
      if (!existing) throw new AppError(404, "PORTAL_USER_NOT_FOUND", "Portal user was not found.");
      const updated = await tx.portalUser.update({ where: { id }, data: { status: "REVOKED" } });
      await this.writeAudit(tx, "PORTAL_ACCESS_REVOKED", "PortalUser", id, actor, existing.caseId);
      return updated;
    });
  }

  async createAppointment(
    input: { caseId: string; participantId: string; type: AppointmentType; scheduledAt: string; location: string; notes?: string },
    actor: ActorContext
  ) {
    return prisma.$transaction(async (tx) => {
      const foundCase = await this.requireCase(tx, input.caseId);
      await this.requirePortalUserOnCase(tx, input.participantId, foundCase.id);
      const appointment = await tx.appointment.create({
        data: {
          caseId: foundCase.id,
          participantId: input.participantId,
          type: input.type,
          scheduledAt: new Date(input.scheduledAt),
          location: input.location,
          notes: input.notes,
          createdById: actor.userId
        }
      });
      await tx.notification.create({
        data: {
          portalUserId: input.participantId,
          title: "Appointment scheduled",
          message: `${input.type.replace(/_/g, " ")} scheduled at ${appointment.scheduledAt.toISOString()}`,
          type: "APPOINTMENT"
        }
      });
      await this.writeTimeline(tx, foundCase.id, "APPOINTMENT_CREATED", "Portal appointment created", actor.userId, {
        appointmentId: appointment.id,
        participantId: input.participantId
      });
      await this.writeAudit(tx, "APPOINTMENT_CREATED", "Appointment", appointment.id, actor, foundCase.id);
      return appointment;
    });
  }

  async requestDocument(input: { caseId: string; requestedFrom: string; title: string; description?: string }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const foundCase = await this.requireCase(tx, input.caseId);
      await this.requirePortalUserOnCase(tx, input.requestedFrom, foundCase.id);
      const request = await tx.documentRequest.create({
        data: {
          caseId: foundCase.id,
          requestedFrom: input.requestedFrom,
          title: input.title,
          description: input.description
        }
      });
      await tx.notification.create({
        data: {
          portalUserId: input.requestedFrom,
          title: "Document requested",
          message: input.title,
          type: "DOCUMENT_REQUEST"
        }
      });
      await this.writeTimeline(tx, foundCase.id, "DOCUMENT_REQUESTED", "Portal document requested", actor.userId, {
        documentRequestId: request.id,
        portalUserId: input.requestedFrom
      });
      await this.writeAudit(tx, "DOCUMENT_REQUESTED", "DocumentRequest", request.id, actor, foundCase.id);
      return request;
    });
  }

  async sendNotice(input: { portalUserId: string; title: string; message: string; type: NotificationType }, actor: ActorContext) {
    return prisma.$transaction(async (tx) => {
      const portalUser = await tx.portalUser.findUnique({ where: { id: input.portalUserId } });
      if (!portalUser) throw new AppError(404, "PORTAL_USER_NOT_FOUND", "Portal user was not found.");
      const notification = await tx.notification.create({
        data: {
          portalUserId: input.portalUserId,
          title: input.title,
          message: input.message,
          type: input.type
        }
      });
      await this.writeTimeline(tx, portalUser.caseId, "NOTICE_SENT", "Portal notice sent", actor.userId, {
        notificationId: notification.id,
        portalUserId: input.portalUserId
      });
      await this.writeAudit(tx, "NOTICE_SENT", "Notification", notification.id, actor, portalUser.caseId);
      return notification;
    });
  }

  async requireToken(token: string) {
    const access = await this.repository.findPortalUserByToken(token);
    if (!access || access.expiresAt.getTime() < Date.now() || access.portalUser.status !== "ACTIVE") {
      throw new AppError(401, "INVALID_PORTAL_TOKEN", "Portal access token is invalid or expired.");
    }
    return access;
  }

  private async requirePortalUser(id: string) {
    const user = await this.repository.findPortalUserById(id);
    if (!user || user.status !== "ACTIVE") {
      throw new AppError(401, "PORTAL_ACCESS_REVOKED", "Portal access is not active.");
    }
    return user;
  }

  private async requireCase(tx: DbClient, publicCaseId: string) {
    const found = await tx.case.findUnique({ where: { caseId: publicCaseId } });
    if (!found) throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");
    return found;
  }

  private async validateParticipant(tx: DbClient, caseInternalId: string, victimId?: string, witnessId?: string) {
    if (victimId) {
      const victim = await tx.victim.findFirst({ where: { id: victimId, caseId: caseInternalId } });
      if (!victim) throw new AppError(400, "INVALID_VICTIM", "Victim does not belong to this case.");
    }
    if (witnessId) {
      const witness = await tx.witness.findFirst({ where: { id: witnessId, caseId: caseInternalId } });
      if (!witness) throw new AppError(400, "INVALID_WITNESS", "Witness does not belong to this case.");
    }
  }

  private async requirePortalUserOnCase(tx: DbClient, portalUserId: string, caseInternalId: string) {
    const user = await tx.portalUser.findFirst({ where: { id: portalUserId, caseId: caseInternalId, status: "ACTIVE" } });
    if (!user) throw new AppError(404, "PORTAL_USER_NOT_FOUND", "Portal user was not found for this case.");
    return user;
  }

  private async pickCaseOfficer(tx: DbClient, caseInternalId: string) {
    const assignment = await tx.caseAssignment.findFirst({
      where: { caseId: caseInternalId, status: "ACTIVE" },
      orderBy: { assignedAt: "asc" }
    });
    if (assignment) return assignment.userId;
    const foundCase = await tx.case.findUnique({ where: { id: caseInternalId } });
    if (!foundCase) throw new AppError(404, "CASE_NOT_FOUND", "Case was not found.");
    return foundCase.createdById;
  }

  private buildDashboard(portalUser: Awaited<ReturnType<PortalRepository["findPortalUserById"]>> & {}) {
    const portalCase = portalUser.case;
    return {
      user: this.serializePortalUser(portalUser),
      case: {
        caseId: portalCase.caseId,
        title: portalCase.title,
        publicStatus: this.publicStatus(portalCase),
        progress: this.publicProgress(portalCase),
        investigatorContact: portalCase.assignments[0]?.user
          ? {
              name: portalCase.assignments[0].user.fullName,
              email: portalCase.assignments[0].user.email,
              phone: portalCase.assignments[0].user.phone
            }
          : null
      }
    };
  }

  private serializePortalUser(portalUser: { id: string; email: string; phone?: string | null; status: string; linkedVictim?: { fullName: string } | null; linkedWitness?: { fullName: string } | null }) {
    return {
      id: portalUser.id,
      email: portalUser.email,
      phone: portalUser.phone,
      status: portalUser.status,
      displayName: portalUser.linkedVictim?.fullName ?? portalUser.linkedWitness?.fullName ?? portalUser.email
    };
  }

  private publicStatus(portalCase: { status: string; evidence: Array<{ status: string }>; reports: Array<{ reportType: string }> }) {
    if (portalCase.status === "CLOSED") return "Closed";
    if (portalCase.evidence.some((item) => item.status === "SUBMITTED_TO_COURT")) return "Sent To Court";
    if (portalCase.reports.some((item) => item.reportType === "COURT_SUBMISSION_PACKAGE" || item.reportType === "INVESTIGATION_REPORT")) return "Chargesheet Prepared";
    if (portalCase.evidence.some((item) => ["SENT_TO_LAB", "UNDER_ANALYSIS"].includes(item.status))) return "Evidence Analysis Ongoing";
    return "Investigation Started";
  }

  private publicProgress(portalCase: { timelineEvents: Array<{ eventType: string; title: string; occurredAt: Date }> }) {
    const allowed = new Set(["CASE_CREATED", "STATUS_CHANGED", "EVIDENCE_UPLOADED", "REPORT_GENERATED", "COURT_PACKAGE_GENERATED"]);
    return portalCase.timelineEvents
      .filter((event) => allowed.has(event.eventType))
      .map((event) => ({
        title: this.publicProgressTitle(event.eventType, event.title),
        occurredAt: event.occurredAt
      }));
  }

  private publicProgressTitle(eventType: string, fallback: string) {
    const titles: Record<string, string> = {
      CASE_CREATED: "Investigation Started",
      STATUS_CHANGED: "Case Status Updated",
      EVIDENCE_UPLOADED: "Evidence Analysis Ongoing",
      REPORT_GENERATED: "Chargesheet Prepared",
      COURT_PACKAGE_GENERATED: "Sent To Court"
    };
    return titles[eventType] ?? fallback;
  }

  private writeTimeline(tx: DbClient, caseInternalId: string, eventType: TimelineEventType, title: string, actorId?: string, metadata?: Prisma.InputJsonValue) {
    return tx.timelineEvent.create({ data: { caseId: caseInternalId, eventType, title, actorId, metadata } });
  }

  private writeAudit(tx: DbClient, actionType: AuditActionType, targetEntity: string, targetId: string | undefined, actor: ActorContext, caseInternalId?: string, metadata?: Prisma.InputJsonValue) {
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

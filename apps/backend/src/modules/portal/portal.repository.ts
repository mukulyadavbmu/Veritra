import { prisma } from "../../database/prisma.js";
import type { DbClient } from "../cases/case.repository.js";

export class PortalRepository {
  findCaseByPublicId(caseId: string, db: DbClient = prisma) {
    return db.case.findUnique({
      where: { caseId },
      include: {
        assignments: { include: { user: true }, where: { status: "ACTIVE" } },
        evidence: true,
        reports: true,
        timelineEvents: { orderBy: { occurredAt: "desc" }, take: 20 }
      }
    });
  }

  findPortalUserById(id: string, db: DbClient = prisma) {
    return db.portalUser.findUnique({
      where: { id },
      include: {
        case: {
          include: {
            assignments: { include: { user: true }, where: { status: "ACTIVE" } },
            evidence: true,
            reports: true,
            timelineEvents: { orderBy: { occurredAt: "desc" }, take: 20 }
          }
        },
        linkedVictim: true,
        linkedWitness: true
      }
    });
  }

  findPortalUserByToken(token: string, db: DbClient = prisma) {
    return db.portalAccessToken.findUnique({
      where: { token },
      include: {
        portalUser: {
          include: {
            case: {
              include: {
                assignments: { include: { user: true }, where: { status: "ACTIVE" } },
                evidence: true,
                reports: true,
                timelineEvents: { orderBy: { occurredAt: "desc" }, take: 20 }
              }
            },
            linkedVictim: true,
            linkedWitness: true
          }
        }
      }
    });
  }

  listPortalUsersByCase(caseId: string) {
    return prisma.portalUser.findMany({
      where: { case: { caseId } },
      include: {
        case: true,
        linkedVictim: true,
        linkedWitness: true,
        accessTokens: { orderBy: { createdAt: "desc" }, take: 3 },
        appointments: { orderBy: { scheduledAt: "desc" } },
        documentRequests: { orderBy: { createdAt: "desc" } },
        notifications: { orderBy: { createdAt: "desc" }, take: 10 }
      },
      orderBy: { createdAt: "desc" }
    });
  }

  listAppointments(portalUserId: string) {
    return prisma.appointment.findMany({
      where: { participantId: portalUserId },
      orderBy: { scheduledAt: "asc" }
    });
  }

  listNotifications(portalUserId: string) {
    return prisma.notification.findMany({
      where: { portalUserId },
      orderBy: { createdAt: "desc" }
    });
  }

  listDocumentRequests(portalUserId: string) {
    return prisma.documentRequest.findMany({
      where: { requestedFrom: portalUserId },
      include: { uploadedFile: true },
      orderBy: { createdAt: "desc" }
    });
  }
}

import type { Prisma } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import type { PaginationQuery } from "../../utils/pagination.js";

export type DbClient = Prisma.TransactionClient | typeof prisma;

export class CaseRepository {
  async findMany(where: Prisma.CaseWhereInput = {}, pagination?: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> }, db: DbClient = prisma) {
    const [data, total] = await Promise.all([
      db.case.findMany({
      where,
      skip: pagination?.skip,
      take: pagination?.take,
      orderBy: pagination?.orderBy ?? { createdAt: "desc" },
      include: {
        assignments: { include: { user: { include: { role: true } } } },
        createdBy: true,
        firRecords: { include: { documentFile: true }, orderBy: { firDate: "desc" } },
        attachments: { include: { documentFile: { include: { hash: true } } }, orderBy: { uploadedAt: "desc" } }
      }
      }),
      db.case.count({ where })
    ]);
    return { data, total };
  }

  findByPublicCaseId(caseId: string, db: DbClient = prisma) {
    return db.case.findUnique({
      where: { caseId },
      include: {
        createdBy: true,
        assignments: { include: { user: { include: { role: true } } } },
        firRecords: { include: { documentFile: true }, orderBy: { firDate: "desc" } },
        attachments: { include: { documentFile: { include: { hash: true } } }, orderBy: { uploadedAt: "desc" } },
        suspects: { orderBy: { createdAt: "desc" } },
        witnesses: { orderBy: { createdAt: "desc" } },
        victims: { orderBy: { createdAt: "desc" } },
        notes: { orderBy: { createdAt: "desc" }, include: { author: true } },
        tasks: { orderBy: { createdAt: "desc" }, include: { assignedTo: true, createdBy: true } },
        evidence: {
          orderBy: { createdAt: "desc" },
          include: {
            currentHolder: true,
            collectionOfficer: true,
            files: { include: { hash: true }, orderBy: { uploadedAt: "desc" } },
            transfers: { include: { fromOfficer: true, toOfficer: true }, orderBy: { timestamp: "desc" } },
            hashes: { orderBy: { createdAt: "desc" } }
          }
        },
        reports: {
          include: { generator: true, exports: { include: { exporter: true }, orderBy: { exportedAt: "desc" } } },
          orderBy: { generatedAt: "desc" }
        },
        missingPersons: {
          include: {
            leads: { include: { evidenceFile: true }, orderBy: { createdAt: "desc" } },
            sightings: { orderBy: { sightedAt: "desc" } },
            createdBy: true
          },
          orderBy: { createdAt: "desc" }
        },
        timelineEvents: { orderBy: { occurredAt: "asc" }, include: { actor: true } },
        auditLogs: { orderBy: { createdAt: "desc" }, include: { user: true } }
      }
    });
  }

  findInternalByPublicCaseId(caseId: string, db: DbClient = prisma) {
    return db.case.findUnique({ where: { caseId } });
  }

  listTimeline(
    caseId: string,
    pagination: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> },
    filters: { q?: string; eventType?: string; actorId?: string } = {},
    db: DbClient = prisma
  ) {
    const where: Prisma.TimelineEventWhereInput = {
      case: { caseId },
      eventType: filters.eventType as Prisma.EnumTimelineEventTypeFilter | undefined,
      actorId: filters.actorId,
      OR: filters.q
        ? [
            { title: { contains: filters.q, mode: "insensitive" } },
            { description: { contains: filters.q, mode: "insensitive" } }
          ]
        : undefined
    };
    return Promise.all([
      db.timelineEvent.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
        include: { actor: true }
      }),
      db.timelineEvent.count({ where })
    ]);
  }

  listAuditLogs(caseId: string, pagination: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> }, db: DbClient = prisma) {
    return Promise.all([
      db.auditLog.findMany({
        where: { case: { caseId } },
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
        include: { user: true }
      }),
      db.auditLog.count({ where: { case: { caseId } } })
    ]);
  }

  findDuplicateCandidates(input: { complainantPhone?: string; complainantAddress?: string; title: string }) {
    const or: Prisma.CaseWhereInput[] = [
      { title: { contains: input.title.split(/\s+/)[0] ?? input.title, mode: "insensitive" } }
    ];
    if (input.complainantPhone) or.push({ complainantPhone: input.complainantPhone });
    if (input.complainantAddress) {
      or.push({ complainantAddress: { contains: input.complainantAddress, mode: "insensitive" } });
    }
    return prisma.case.findMany({
      where: {
        OR: or
      },
      take: 50,
      orderBy: { createdAt: "desc" }
    });
  }

  listSimilarityIndexes() {
    return prisma.caseSimilarityIndex.findMany({
      include: { case: { select: { caseId: true, title: true, status: true, priority: true } } },
      orderBy: { updatedAt: "desc" },
      take: 100
    });
  }
}

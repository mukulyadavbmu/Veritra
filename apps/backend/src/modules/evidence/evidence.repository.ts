import type { Prisma } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import type { PaginationQuery } from "../../utils/pagination.js";
import type { DbClient } from "../cases/case.repository.js";

export class EvidenceRepository {
  async search(filters: { caseId?: string; q?: string; evidenceType?: string; status?: string; caseWhere?: Prisma.CaseWhereInput }, pagination?: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> }) {
    const where: Prisma.EvidenceWhereInput = {
        case: filters.caseId ? { caseId: filters.caseId } : undefined,
        evidenceType: filters.evidenceType as Prisma.EnumEvidenceTypeFilter | undefined,
        status: filters.status as Prisma.EnumEvidenceStatusFilter | undefined,
        OR: filters.q
          ? [
              { evidenceId: { contains: filters.q, mode: "insensitive" } },
              { title: { contains: filters.q, mode: "insensitive" } },
              { description: { contains: filters.q, mode: "insensitive" } }
            ]
          : undefined
      };
    if (filters.caseWhere) where.case = { ...(where.case as object), ...filters.caseWhere };
    const [data, total] = await Promise.all([
      prisma.evidence.findMany({
      where,
      include: this.defaultInclude(),
      skip: pagination?.skip,
      take: pagination?.take,
      orderBy: pagination?.orderBy ?? { createdAt: "desc" }
      }),
      prisma.evidence.count({ where })
    ]);
    return { data, total };
  }

  findByEvidenceId(evidenceId: string, db: DbClient = prisma) {
    return db.evidence.findUnique({
      where: { evidenceId },
      include: this.defaultInclude()
    });
  }

  findInternalByEvidenceId(evidenceId: string, db: DbClient = prisma) {
    return db.evidence.findUnique({ where: { evidenceId }, include: { case: true } });
  }

  async findByCaseId(caseId: string, pagination?: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> }) {
    const where = { case: { caseId } };
    const [data, total] = await Promise.all([
      prisma.evidence.findMany({
      where: { case: { caseId } },
      include: this.defaultInclude(),
      skip: pagination?.skip,
      take: pagination?.take,
      orderBy: pagination?.orderBy ?? { createdAt: "desc" }
      }),
      prisma.evidence.count({ where })
    ]);
    return { data, total };
  }

  private defaultInclude() {
    return {
      case: true,
      collectionOfficer: true,
      currentHolder: true,
      files: {
        include: { hash: true },
        orderBy: { uploadedAt: "desc" as const }
      },
      transfers: {
        include: { fromOfficer: true, toOfficer: true },
        orderBy: { timestamp: "desc" as const }
      },
      hashes: {
        orderBy: { createdAt: "desc" as const }
      }
    };
  }
}

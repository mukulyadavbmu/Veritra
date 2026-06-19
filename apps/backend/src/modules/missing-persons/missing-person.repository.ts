import { prisma } from "../../database/prisma.js";
import type { PaginationQuery } from "../../utils/pagination.js";
import type { DbClient } from "../cases/case.repository.js";

const includeDetails = {
  case: true,
  createdBy: true,
  leads: { include: { evidenceFile: true }, orderBy: { createdAt: "desc" as const } },
  sightings: { orderBy: { sightedAt: "desc" as const } }
};

export class MissingPersonRepository {
  async list(where = {}, pagination?: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> }) {
    const [data, total] = await Promise.all([
      prisma.missingPerson.findMany({
        where,
        include: includeDetails,
        skip: pagination?.skip,
        take: pagination?.take,
        orderBy: pagination?.orderBy ?? { createdAt: "desc" }
      }),
      prisma.missingPerson.count({ where })
    ]);
    return { data, total };
  }

  async listByCase(caseId: string, pagination?: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> }) {
    const where = { case: { caseId } };
    const [data, total] = await Promise.all([
      prisma.missingPerson.findMany({
      where: { case: { caseId } },
      include: includeDetails,
      skip: pagination?.skip,
      take: pagination?.take,
      orderBy: pagination?.orderBy ?? { createdAt: "desc" }
      }),
      prisma.missingPerson.count({ where })
    ]);
    return { data, total };
  }

  findById(id: string, db: DbClient = prisma) {
    return db.missingPerson.findUnique({ where: { id }, include: includeDetails });
  }

  findInternalById(id: string, db: DbClient = prisma) {
    return db.missingPerson.findUnique({ where: { id }, include: { case: true } });
  }
}

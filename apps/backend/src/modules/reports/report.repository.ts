import type { Prisma } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import type { PaginationQuery } from "../../utils/pagination.js";
import type { DbClient } from "../cases/case.repository.js";

export class ReportRepository {
  async list(filters: { caseId?: string; reportType?: string; caseWhere?: Prisma.CaseWhereInput }, pagination?: PaginationQuery & { skip: number; take: number; orderBy: Record<string, "asc" | "desc"> }) {
    const caseFilters = [
      filters.caseId ? { caseId: filters.caseId } : undefined,
      filters.caseWhere
    ].filter(Boolean) as Prisma.CaseWhereInput[];
    const where: Prisma.ReportWhereInput = {
        case: caseFilters.length ? { is: { AND: caseFilters } } : undefined,
        reportType: filters.reportType as never
      };
    const [data, total] = await Promise.all([
      prisma.report.findMany({
      where,
      include: this.include(),
      skip: pagination?.skip,
      take: pagination?.take,
      orderBy: pagination?.orderBy ?? { generatedAt: "desc" }
      }),
      prisma.report.count({ where })
    ]);
    return { data, total };
  }

  findById(id: string, db: DbClient = prisma) {
    return db.report.findUnique({
      where: { id },
      include: this.include()
    });
  }

  private include() {
    return {
      case: true,
      generator: true,
      exports: { include: { exporter: true }, orderBy: { exportedAt: "desc" as const } }
    };
  }
}

import type { Prisma } from "@prisma/client";
import { prisma } from "../../database/prisma.js";
import type { DbClient } from "../cases/case.repository.js";

const searchInclude = {
  case: true,
  searchedBy: true,
  results: {
    include: { reviewedBy: true },
    orderBy: { confidenceScore: "desc" as const }
  },
  reports: {
    include: { generatedBy: true },
    orderBy: { generatedAt: "desc" as const }
  }
};

export class PublicIntelligenceRepository {
  createSearch(data: Prisma.PublicIntelligenceSearchUncheckedCreateInput, db: DbClient = prisma) {
    return db.publicIntelligenceSearch.create({ data });
  }

  createResult(data: Prisma.PublicIntelligenceResultUncheckedCreateInput, db: DbClient = prisma) {
    return db.publicIntelligenceResult.create({ data });
  }

  findSearchById(id: string, db: DbClient = prisma) {
    return db.publicIntelligenceSearch.findUnique({
      where: { id },
      include: searchInclude
    });
  }

  listSearches(where: Prisma.PublicIntelligenceSearchWhereInput = {}) {
    return prisma.publicIntelligenceSearch.findMany({
      where,
      include: searchInclude,
      orderBy: { searchedAt: "desc" }
    });
  }

  findResultById(id: string, db: DbClient = prisma) {
    return db.publicIntelligenceResult.findUnique({
      where: { id },
      include: {
        search: { include: { case: true } },
        reviewedBy: true
      }
    });
  }

  findReportById(id: string, db: DbClient = prisma) {
    return db.publicIntelligenceReport.findUnique({
      where: { id },
      include: {
        search: { include: searchInclude },
        case: true,
        generatedBy: true
      }
    });
  }

  listReports(where: Prisma.PublicIntelligenceReportWhereInput = {}) {
    return prisma.publicIntelligenceReport.findMany({
      where,
      include: { case: true, search: true, generatedBy: true },
      orderBy: { generatedAt: "desc" }
    });
  }
}

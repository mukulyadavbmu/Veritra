import { prisma } from "../../database/prisma.js";
import type { DbClient } from "../cases/case.repository.js";

export class CrimeSceneRepository {
  list() {
    return prisma.crimeSceneSession.findMany({
      include: this.include(),
      orderBy: { startedAt: "desc" }
    });
  }

  findById(id: string, db: DbClient = prisma) {
    return db.crimeSceneSession.findUnique({
      where: { id },
      include: this.include()
    });
  }

  private include() {
    return {
      case: true,
      officer: true,
      checklistItems: { orderBy: { sortOrder: "asc" as const } },
      photos: { include: { officer: true, evidence: true }, orderBy: { timestamp: "desc" as const } },
      voiceNotes: { include: { officer: true, evidence: true }, orderBy: { timestamp: "desc" as const } }
    };
  }
}

import { prisma } from "../../database/prisma.js";

export class AnalyticsRepository {
  getCases() {
    return prisma.case.findMany({
      include: {
        assignments: { include: { user: true } },
        evidence: true,
        tasks: true,
        reports: true,
        timelineEvents: true,
        entityLinks: true,
        suspects: true,
        witnesses: true,
        victims: true,
        missingPersons: { include: { leads: true } }
      }
    });
  }

  getOfficers() {
    return prisma.user.findMany({
      where: {
        role: {
          code: { in: ["SHO", "INVESTIGATING_OFFICER", "CRIME_SCENE_OFFICER", "FORENSIC_OFFICER"] }
        }
      },
      include: {
        role: true,
        caseAssignments: { include: { case: true } },
        assignedTasks: true,
        collectedEvidence: true,
        timelineEvents: true,
        auditLogs: true
      }
    });
  }

  getTimelineEvents() {
    return prisma.timelineEvent.findMany({
      include: { actor: true, case: true },
      orderBy: { occurredAt: "asc" }
    });
  }

  getReports() {
    return prisma.report.findMany();
  }

  async getIntelligenceCounts() {
    const [entities, links, similarityResults, recommendations, missingPersons, locatedMissingPersons, openMissingPersons, leads] = await Promise.all([
      prisma.intelligenceEntity.count(),
      prisma.entityLink.count(),
      prisma.caseSimilarityResult.count(),
      prisma.investigationRecommendation.count(),
      prisma.missingPerson.count(),
      prisma.missingPerson.count({ where: { status: "LOCATED" } }),
      prisma.missingPerson.count({ where: { status: "MISSING" } }),
      prisma.missingPersonLead.count()
    ]);
    return { entities, links, similarityResults, recommendations, missingPersons, locatedMissingPersons, openMissingPersons, leads };
  }

  createSnapshot(area: "OVERVIEW" | "CASES" | "OFFICERS" | "INVESTIGATIONS" | "CRIME", metrics: unknown) {
    return prisma.analyticsSnapshot.create({
      data: {
        area,
        metrics: metrics as never
      }
    });
  }

  getLatestSnapshot(area: "OVERVIEW" | "CASES" | "OFFICERS" | "INVESTIGATIONS" | "CRIME") {
    return prisma.analyticsSnapshot.findFirst({
      where: { area },
      orderBy: { generatedAt: "desc" }
    });
  }
}

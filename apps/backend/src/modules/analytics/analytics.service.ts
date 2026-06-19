import { AnalyticsRepository } from "./analytics.repository.js";

export class AnalyticsService {
  constructor(private readonly repository = new AnalyticsRepository()) {}

  async overview() {
    const cached = await this.repository.getLatestSnapshot("OVERVIEW");
    if (cached) return cached.metrics;
    return this.computeOverview();
  }

  async cases() {
    const cached = await this.repository.getLatestSnapshot("CASES");
    if (cached) return cached.metrics;
    return this.computeCases();
  }

  async officers() {
    const cached = await this.repository.getLatestSnapshot("OFFICERS");
    if (cached) return cached.metrics;
    return this.computeOfficers();
  }

  async investigations() {
    const cached = await this.repository.getLatestSnapshot("INVESTIGATIONS");
    if (cached) return cached.metrics;
    return this.computeInvestigations();
  }

  async crime() {
    const cached = await this.repository.getLatestSnapshot("CRIME");
    if (cached) return cached.metrics;
    return this.computeCrime();
  }

  async refresh() {
    const [overview, cases, officers, investigations, crime] = await Promise.all([
      this.computeOverview(),
      this.computeCases(),
      this.computeOfficers(),
      this.computeInvestigations(),
      this.computeCrime()
    ]);
    await Promise.all([
      this.repository.createSnapshot("OVERVIEW", overview),
      this.repository.createSnapshot("CASES", cases),
      this.repository.createSnapshot("OFFICERS", officers),
      this.repository.createSnapshot("INVESTIGATIONS", investigations),
      this.repository.createSnapshot("CRIME", crime)
    ]);
    return { overview, cases, officers, investigations, crime };
  }

  private async computeOverview() {
    const [cases, officers, reports, intelligence] = await Promise.all([
      this.repository.getCases(),
      this.repository.getOfficers(),
      this.repository.getReports(),
      this.repository.getIntelligenceCounts()
    ]);
    const metrics = {
      activeCases: cases.filter((item) => !["CLOSED", "CASE_CLOSED", "ARCHIVED"].includes(item.status)).length,
      closedCases: cases.filter((item) => ["CLOSED", "CASE_CLOSED"].includes(item.status)).length,
      pendingCases: cases.filter((item) => ["DRAFT", "OPEN", "ON_HOLD", "FIR_REGISTERED"].includes(item.status)).length,
      evidenceCount: cases.reduce((sum, item) => sum + item.evidence.length, 0),
      taskAnalytics: this.taskAnalytics(cases.flatMap((item) => item.tasks)),
      missingPersonsCount: intelligence.missingPersons,
      locatedMissingPersons: intelligence.locatedMissingPersons,
      openMissingPersons: intelligence.openMissingPersons,
      reportCount: reports.length,
      officerCount: officers.length,
      intelligence
    };
    return metrics;
  }

  private async computeCases() {
    const cases = await this.repository.getCases();
    const closedCases = cases.filter((item) => ["CLOSED", "CASE_CLOSED"].includes(item.status));
    const closureDurations = closedCases.map((item) => item.updatedAt.getTime() - item.createdAt.getTime());
    const metrics = {
      activeCases: cases.filter((item) => !["CLOSED", "CASE_CLOSED", "ARCHIVED"].includes(item.status)).length,
      closedCases: closedCases.length,
      pendingCases: cases.filter((item) => ["DRAFT", "OPEN", "ON_HOLD", "FIR_REGISTERED"].includes(item.status)).length,
      averageClosureTimeDays: this.averageDays(closureDurations),
      casesByCrimeType: this.countBy(cases, (item) => item.crimeType),
      casesByPriority: this.countBy(cases, (item) => item.priority),
      taskAnalytics: this.taskAnalytics(cases.flatMap((item) => item.tasks))
    };
    return metrics;
  }

  private async computeOfficers() {
    const officers = await this.repository.getOfficers();
    const metrics = {
      officers: officers.map((officer) => ({
        id: officer.id,
        name: officer.fullName,
        role: officer.role.name,
        casesAssigned: officer.caseAssignments.length,
        casesClosed: officer.caseAssignments.filter((assignment) => ["CLOSED", "CASE_CLOSED"].includes(assignment.case.status)).length,
        tasksCompleted: officer.assignedTasks.filter((task) => task.status === "COMPLETED").length,
        pendingTasks: officer.assignedTasks.filter((task) => task.status !== "COMPLETED" && task.status !== "CANCELLED").length,
        overdueTasks: officer.assignedTasks.filter((task) => task.status !== "COMPLETED" && task.dueAt && task.dueAt < new Date()).length,
        evidenceAdded: officer.collectedEvidence.length,
        evidenceReviews: officer.auditLogs.filter((log) => ["HASH_VERIFIED", "EVIDENCE_UPDATED"].includes(log.actionType)).length,
        timelineActivityCount: officer.timelineEvents.length
      })),
      workload: officers.map((officer) => ({
        officerId: officer.id,
        name: officer.fullName,
        casesPerOfficer: officer.caseAssignments.length,
        tasksPerOfficer: officer.assignedTasks.length,
        evidenceReviewsPerOfficer: officer.auditLogs.filter((log) => ["HASH_VERIFIED", "EVIDENCE_UPDATED"].includes(log.actionType)).length
      }))
    };
    return metrics;
  }

  private async computeInvestigations() {
    const [cases, reports, intelligence] = await Promise.all([
      this.repository.getCases(),
      this.repository.getReports(),
      this.repository.getIntelligenceCounts()
    ]);
    const durations = cases.map((item) => {
      const end = item.status === "CLOSED" || item.status === "CASE_CLOSED" || item.status === "ARCHIVED" ? item.updatedAt : new Date();
      return end.getTime() - item.createdAt.getTime();
    });
    const metrics = {
      averageInvestigationDurationDays: this.averageDays(durations),
      averageEvidencePerCase: cases.length ? cases.reduce((sum, item) => sum + item.evidence.length, 0) / cases.length : 0,
      similarCaseDensity: cases.length ? intelligence.similarityResults / cases.length : 0,
      linkedEntityCounts: intelligence.links,
      leadsPerCase: cases.length ? intelligence.leads / cases.length : 0,
      reportGenerationCounts: this.countBy(reports, (item) => item.reportType),
      intelligenceStatistics: intelligence
    };
    return metrics;
  }

  private async computeCrime() {
    const cases = await this.repository.getCases();
    const metrics = {
      crimeTypeDistribution: this.countBy(cases, (item) => item.crimeType),
      monthlyCrimeTrends: this.countBy(cases, (item) => `${item.createdAt.getFullYear()}-${String(item.createdAt.getMonth() + 1).padStart(2, "0")}`),
      geographicDistribution: this.countBy(cases, (item) => this.locationKey(item.location)),
      priorityDistribution: this.countBy(cases, (item) => item.priority)
    };
    return metrics;
  }

  private averageDays(durationsMs: number[]) {
    if (!durationsMs.length) return 0;
    const averageMs = durationsMs.reduce((sum, item) => sum + item, 0) / durationsMs.length;
    return Number((averageMs / (1000 * 60 * 60 * 24)).toFixed(2));
  }

  private countBy<T>(rows: T[], pick: (row: T) => string) {
    return rows.reduce<Array<{ name: string; value: number }>>((acc, row) => {
      const name = pick(row) || "Unknown";
      const existing = acc.find((item) => item.name === name);
      if (existing) existing.value += 1;
      else acc.push({ name, value: 1 });
      return acc;
    }, []);
  }

  private locationKey(location: unknown) {
    if (location && typeof location === "object") {
      const value = location as { city?: string; state?: string };
      return [value.city, value.state].filter(Boolean).join(", ") || "Unknown";
    }
    return "Unknown";
  }

  private taskAnalytics(tasks: Array<{ status: string; dueAt?: Date | null }>) {
    const now = new Date();
    return {
      pendingTasks: tasks.filter((task) => task.status !== "COMPLETED" && task.status !== "CANCELLED").length,
      overdueTasks: tasks.filter((task) => task.status !== "COMPLETED" && task.dueAt && task.dueAt < now).length,
      completedTasks: tasks.filter((task) => task.status === "COMPLETED").length
    };
  }
}

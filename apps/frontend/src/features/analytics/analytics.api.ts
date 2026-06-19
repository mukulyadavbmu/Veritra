import { apiRequest } from "../../shared/api/http";

export type AnalyticsPoint = {
  name: string;
  value: number;
};

export type IntelligenceStatistics = {
  entities: number;
  links: number;
  similarityResults: number;
  recommendations: number;
};

export type OverviewAnalytics = {
  activeCases: number;
  closedCases: number;
  pendingCases: number;
  evidenceCount: number;
  taskAnalytics: TaskAnalytics;
  reportCount: number;
  officerCount: number;
  intelligence: IntelligenceStatistics;
};

export type TaskAnalytics = {
  pendingTasks: number;
  overdueTasks: number;
  completedTasks: number;
};

export type CaseAnalytics = {
  activeCases: number;
  closedCases: number;
  pendingCases: number;
  averageClosureTimeDays: number;
  casesByCrimeType: AnalyticsPoint[];
  casesByPriority: AnalyticsPoint[];
  taskAnalytics: TaskAnalytics;
};

export type OfficerAnalytics = {
  officers: Array<{
    id: string;
    name: string;
    role: string;
    casesAssigned: number;
    casesClosed: number;
    tasksCompleted: number;
    pendingTasks: number;
    overdueTasks: number;
    evidenceAdded: number;
    evidenceReviews: number;
    timelineActivityCount: number;
  }>;
  workload: Array<{
    officerId: string;
    name: string;
    casesPerOfficer: number;
    tasksPerOfficer: number;
    evidenceReviewsPerOfficer: number;
  }>;
};

export type InvestigationAnalytics = {
  averageInvestigationDurationDays: number;
  averageEvidencePerCase: number;
  similarCaseDensity: number;
  linkedEntityCounts: number;
  reportGenerationCounts: AnalyticsPoint[];
  intelligenceStatistics: IntelligenceStatistics;
};

export type CrimeAnalytics = {
  crimeTypeDistribution: AnalyticsPoint[];
  monthlyCrimeTrends: AnalyticsPoint[];
  geographicDistribution: AnalyticsPoint[];
  priorityDistribution: AnalyticsPoint[];
};

export const analyticsApi = {
  overview: () => apiRequest<OverviewAnalytics>("/analytics/overview"),
  cases: () => apiRequest<CaseAnalytics>("/analytics/cases"),
  officers: () => apiRequest<OfficerAnalytics>("/analytics/officers"),
  investigations: () => apiRequest<InvestigationAnalytics>("/analytics/investigations"),
  crime: () => apiRequest<CrimeAnalytics>("/analytics/crime")
};

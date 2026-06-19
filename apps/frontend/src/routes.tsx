import { lazy, Suspense, type ReactElement } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppLayout } from "./shared/layout/AppLayout";
import { ProtectedRoute } from "./shared/routing/ProtectedRoute";
import { LoadingState } from "./shared/ui/LoadingState";

const LoginPage = lazy(() => import("./features/auth/LoginPage").then((module) => ({ default: module.LoginPage })));
const AnalyticsDashboardPage = lazy(() => import("./features/analytics/AnalyticsDashboardPage").then((module) => ({ default: module.AnalyticsDashboardPage })));
const CaseListPage = lazy(() => import("./features/cases/CaseListPage").then((module) => ({ default: module.CaseListPage })));
const CaseWorkspaceShell = lazy(() => import("./features/cases/CaseWorkspaceShell").then((module) => ({ default: module.CaseWorkspaceShell })));
const CreateCasePage = lazy(() => import("./features/cases/CreateCasePage").then((module) => ({ default: module.CreateCasePage })));
const CrimeSceneSessionDetailPage = lazy(() => import("./features/crime-scenes/CrimeSceneSessionDetailPage").then((module) => ({ default: module.CrimeSceneSessionDetailPage })));
const CrimeSceneSessionsPage = lazy(() => import("./features/crime-scenes/CrimeSceneSessionsPage").then((module) => ({ default: module.CrimeSceneSessionsPage })));
const DashboardShell = lazy(() => import("./features/dashboard/DashboardShell").then((module) => ({ default: module.DashboardShell })));
const CreateEvidencePage = lazy(() => import("./features/evidence/CreateEvidencePage").then((module) => ({ default: module.CreateEvidencePage })));
const EvidenceDetailPage = lazy(() => import("./features/evidence/EvidenceDetailPage").then((module) => ({ default: module.EvidenceDetailPage })));
const EvidenceListPage = lazy(() => import("./features/evidence/EvidenceListPage").then((module) => ({ default: module.EvidenceListPage })));
const EntityExplorerPage = lazy(() => import("./features/intelligence/EntityExplorerPage").then((module) => ({ default: module.EntityExplorerPage })));
const IntelligenceDashboardPage = lazy(() => import("./features/intelligence/IntelligenceDashboardPage").then((module) => ({ default: module.IntelligenceDashboardPage })));
const PublicEntityResolutionPage = lazy(() => import("./features/intelligence/PublicEntityResolutionPage").then((module) => ({ default: module.PublicEntityResolutionPage })));
const PublicIntelligenceReportPage = lazy(() => import("./features/intelligence/PublicIntelligenceReportPage").then((module) => ({ default: module.PublicIntelligenceReportPage })));
const PublicIntelligenceSearchPage = lazy(() => import("./features/intelligence/PublicIntelligenceSearchPage").then((module) => ({ default: module.PublicIntelligenceSearchPage })));
const PublicSearchResultsPage = lazy(() => import("./features/intelligence/PublicSearchResultsPage").then((module) => ({ default: module.PublicSearchResultsPage })));
const FamilySubmissionPage = lazy(() => import("./features/missing-persons/FamilySubmissionPage").then((module) => ({ default: module.FamilySubmissionPage })));
const LeadManagementPage = lazy(() => import("./features/missing-persons/LeadManagementPage").then((module) => ({ default: module.LeadManagementPage })));
const MissingPersonDetailPage = lazy(() => import("./features/missing-persons/MissingPersonDetailPage").then((module) => ({ default: module.MissingPersonDetailPage })));
const MissingPersonsDashboardPage = lazy(() => import("./features/missing-persons/MissingPersonsDashboardPage").then((module) => ({ default: module.MissingPersonsDashboardPage })));
const SightingMapPage = lazy(() => import("./features/missing-persons/SightingMapPage").then((module) => ({ default: module.SightingMapPage })));
const AppointmentsPage = lazy(() => import("./features/portal/AppointmentsPage").then((module) => ({ default: module.AppointmentsPage })));
const DocumentUploadPage = lazy(() => import("./features/portal/DocumentUploadPage").then((module) => ({ default: module.DocumentUploadPage })));
const InvestigatorPortalManagementPage = lazy(() => import("./features/portal/InvestigatorPortalManagementPage").then((module) => ({ default: module.InvestigatorPortalManagementPage })));
const NotificationsPage = lazy(() => import("./features/portal/NotificationsPage").then((module) => ({ default: module.NotificationsPage })));
const PortalLayout = lazy(() => import("./features/portal/PortalLayout").then((module) => ({ default: module.PortalLayout })));
const VictimDashboardPage = lazy(() => import("./features/portal/VictimDashboardPage").then((module) => ({ default: module.VictimDashboardPage })));
const VictimPortalLoginPage = lazy(() => import("./features/portal/VictimPortalLoginPage").then((module) => ({ default: module.VictimPortalLoginPage })));
const CourtPackagePage = lazy(() => import("./features/reports/CourtPackagePage").then((module) => ({ default: module.CourtPackagePage })));
const GenerateReportPage = lazy(() => import("./features/reports/GenerateReportPage").then((module) => ({ default: module.GenerateReportPage })));
const ReportsDashboardPage = lazy(() => import("./features/reports/ReportsDashboardPage").then((module) => ({ default: module.ReportsDashboardPage })));
const ReportViewerPage = lazy(() => import("./features/reports/ReportViewerPage").then((module) => ({ default: module.ReportViewerPage })));
const ActiveSessionsPage = lazy(() => import("./features/security/ActiveSessionsPage").then((module) => ({ default: module.ActiveSessionsPage })));
const LoginHistoryPage = lazy(() => import("./features/security/LoginHistoryPage").then((module) => ({ default: module.LoginHistoryPage })));

function page(element: ReactElement) {
  return <Suspense fallback={<LoadingState />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: page(<LoginPage />)
  },
  {
    path: "/portal/login",
    element: page(<VictimPortalLoginPage />)
  },
  {
    path: "/portal",
    element: page(<PortalLayout />),
    children: [
      { index: true, element: <Navigate to="/portal/dashboard" replace /> },
      { path: "dashboard", element: page(<VictimDashboardPage />) },
      { path: "appointments", element: page(<AppointmentsPage />) },
      { path: "documents", element: page(<DocumentUploadPage />) },
      { path: "missing-persons", element: page(<FamilySubmissionPage />) },
      { path: "notifications", element: page(<NotificationsPage />) }
    ]
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "dashboard", element: page(<DashboardShell />) },
      { path: "cases", element: page(<CaseListPage />) },
      { path: "cases/new", element: page(<CreateCasePage />) },
      { path: "cases/:caseId", element: page(<CaseWorkspaceShell />) },
      { path: "crime-scenes", element: page(<CrimeSceneSessionsPage />) },
      { path: "crime-scenes/:id", element: page(<CrimeSceneSessionDetailPage />) },
      { path: "evidence", element: page(<EvidenceListPage />) },
      { path: "evidence/new", element: page(<CreateEvidencePage />) },
      { path: "evidence/:evidenceId", element: page(<EvidenceDetailPage />) },
      { path: "reports", element: page(<ReportsDashboardPage />) },
      { path: "reports/generate", element: page(<GenerateReportPage />) },
      { path: "reports/court-package", element: page(<CourtPackagePage />) },
      { path: "reports/:id", element: page(<ReportViewerPage />) },
      { path: "analytics", element: page(<AnalyticsDashboardPage />) },
      { path: "intelligence", element: page(<IntelligenceDashboardPage />) },
      { path: "intelligence/public", element: page(<PublicIntelligenceSearchPage />) },
      { path: "intelligence/public/reports/:reportId", element: page(<PublicIntelligenceReportPage />) },
      { path: "intelligence/public/:id", element: page(<PublicSearchResultsPage />) },
      { path: "intelligence/public/:id/resolution", element: page(<PublicEntityResolutionPage />) },
      { path: "intelligence/entities/:entityId", element: page(<EntityExplorerPage />) },
      { path: "missing-persons", element: page(<MissingPersonsDashboardPage />) },
      { path: "missing-persons/:id", element: page(<MissingPersonDetailPage />) },
      { path: "missing-persons/:id/leads", element: page(<LeadManagementPage />) },
      { path: "missing-persons/:id/sightings", element: page(<SightingMapPage />) },
      { path: "portal-management", element: page(<InvestigatorPortalManagementPage />) },
      { path: "security/login-history", element: page(<LoginHistoryPage />) },
      { path: "security/sessions", element: page(<ActiveSessionsPage />) }
    ]
  }
]);

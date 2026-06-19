import { Activity, BarChart3, BriefcaseBusiness, Database, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  analyticsApi,
  type AnalyticsPoint,
  type CaseAnalytics,
  type CrimeAnalytics,
  type InvestigationAnalytics,
  type OfficerAnalytics,
  type OverviewAnalytics
} from "./analytics.api";

const sections = ["Overview", "Cases", "Officers", "Investigations", "Crime"] as const;
type Section = (typeof sections)[number];

const chartColors = ["#1f6f78", "#b64f37", "#2f6b3f", "#7b5ea7", "#b7832f", "#3f648c"];

export function AnalyticsDashboardPage() {
  const [activeSection, setActiveSection] = useState<Section>("Overview");
  const [overview, setOverview] = useState<OverviewAnalytics | null>(null);
  const [caseMetrics, setCaseMetrics] = useState<CaseAnalytics | null>(null);
  const [officerMetrics, setOfficerMetrics] = useState<OfficerAnalytics | null>(null);
  const [investigationMetrics, setInvestigationMetrics] = useState<InvestigationAnalytics | null>(null);
  const [crimeMetrics, setCrimeMetrics] = useState<CrimeAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      analyticsApi.overview(),
      analyticsApi.cases(),
      analyticsApi.officers(),
      analyticsApi.investigations(),
      analyticsApi.crime()
    ])
      .then(([overviewData, caseData, officerData, investigationData, crimeData]) => {
        setOverview(overviewData);
        setCaseMetrics(caseData);
        setOfficerMetrics(officerData);
        setInvestigationMetrics(investigationData);
        setCrimeMetrics(crimeData);
      })
      .catch((caught: Error) => setError(caught.message));
  }, []);

  const topOfficers = useMemo(
    () => [...(officerMetrics?.officers ?? [])].sort((a, b) => b.timelineActivityCount - a.timelineActivityCount).slice(0, 6),
    [officerMetrics]
  );

  if (error) {
    return <p className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  }

  if (!overview || !caseMetrics || !officerMetrics || !investigationMetrics || !crimeMetrics) {
    return <p className="text-sm text-neutral-600">Loading analytics dashboard...</p>;
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-brand">Analytics Dashboard</p>
          <h1 className="text-2xl font-semibold">Operational intelligence</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {sections.map((section) => (
            <button
              key={section}
              type="button"
              onClick={() => setActiveSection(section)}
              className={`rounded border px-3 py-2 text-sm ${
                activeSection === section ? "border-brand bg-brand text-white" : "border-line bg-white hover:bg-neutral-50"
              }`}
            >
              {section}
            </button>
          ))}
        </div>
      </div>

      {activeSection === "Overview" ? (
        <OverviewSection overview={overview} caseMetrics={caseMetrics} investigationMetrics={investigationMetrics} topOfficers={topOfficers} />
      ) : null}
      {activeSection === "Cases" ? <CasesSection metrics={caseMetrics} /> : null}
      {activeSection === "Officers" ? <OfficersSection metrics={officerMetrics} /> : null}
      {activeSection === "Investigations" ? <InvestigationsSection metrics={investigationMetrics} /> : null}
      {activeSection === "Crime" ? <CrimeSection metrics={crimeMetrics} /> : null}
    </section>
  );
}

function OverviewSection({
  overview,
  caseMetrics,
  investigationMetrics,
  topOfficers
}: {
  overview: OverviewAnalytics;
  caseMetrics: CaseAnalytics;
  investigationMetrics: InvestigationAnalytics;
  topOfficers: OfficerAnalytics["officers"];
}) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={BriefcaseBusiness} label="Active Cases" value={overview.activeCases} />
        <KpiCard icon={ShieldCheck} label="Closed Cases" value={overview.closedCases} />
        <KpiCard icon={Activity} label="Pending Tasks" value={overview.taskAnalytics.pendingTasks} />
        <KpiCard icon={Database} label="Evidence Records" value={overview.evidenceCount} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Cases by Priority">
          <DistributionChart data={caseMetrics.casesByPriority} />
        </ChartPanel>
        <ChartPanel title="Top Officer Activity">
          <BarChartBlock data={topOfficers.map((officer) => ({ name: officer.name, value: officer.timelineActivityCount }))} />
        </ChartPanel>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <MetricBlock label="Average Closure Time" value={`${caseMetrics.averageClosureTimeDays} days`} />
        <MetricBlock label="Average Evidence Per Case" value={investigationMetrics.averageEvidencePerCase.toFixed(2)} />
        <MetricBlock label="Similarity Density" value={investigationMetrics.similarCaseDensity.toFixed(2)} />
      </div>
    </div>
  );
}

function CasesSection({ metrics }: { metrics: CaseAnalytics }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-4">
        <KpiCard icon={BriefcaseBusiness} label="Active" value={metrics.activeCases} />
        <KpiCard icon={ShieldCheck} label="Closed" value={metrics.closedCases} />
        <KpiCard icon={Activity} label="Pending" value={metrics.pendingCases} />
        <MetricBlock label="Avg Closure Time" value={`${metrics.averageClosureTimeDays} days`} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <MetricBlock label="Pending Tasks" value={metrics.taskAnalytics.pendingTasks} />
        <MetricBlock label="Overdue Tasks" value={metrics.taskAnalytics.overdueTasks} />
        <MetricBlock label="Completed Tasks" value={metrics.taskAnalytics.completedTasks} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Crime Type Distribution">
          <BarChartBlock data={metrics.casesByCrimeType} />
        </ChartPanel>
        <ChartPanel title="Priority Distribution">
          <DistributionChart data={metrics.casesByPriority} />
        </ChartPanel>
      </div>
    </div>
  );
}

function OfficersSection({ metrics }: { metrics: OfficerAnalytics }) {
  return (
    <div className="space-y-5">
      <ChartPanel title="Officer Timeline Activity">
        <BarChartBlock data={metrics.officers.map((officer) => ({ name: officer.name, value: officer.timelineActivityCount }))} />
      </ChartPanel>
      <div className="overflow-hidden rounded border border-line bg-white">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-4 py-3">Officer</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Assigned</th>
              <th className="px-4 py-3">Closed</th>
              <th className="px-4 py-3">Tasks Done</th>
              <th className="px-4 py-3">Pending</th>
              <th className="px-4 py-3">Overdue</th>
              <th className="px-4 py-3">Evidence Added</th>
              <th className="px-4 py-3">Evidence Reviews</th>
              <th className="px-4 py-3">Timeline</th>
            </tr>
          </thead>
          <tbody>
            {metrics.officers.map((officer) => (
              <tr key={officer.id} className="border-t border-line">
                <td className="px-4 py-3 font-medium">{officer.name}</td>
                <td className="px-4 py-3 text-neutral-600">{officer.role}</td>
                <td className="px-4 py-3">{officer.casesAssigned}</td>
                <td className="px-4 py-3">{officer.casesClosed}</td>
                <td className="px-4 py-3">{officer.tasksCompleted}</td>
                <td className="px-4 py-3">{officer.pendingTasks}</td>
                <td className="px-4 py-3">{officer.overdueTasks}</td>
                <td className="px-4 py-3">{officer.evidenceAdded}</td>
                <td className="px-4 py-3">{officer.evidenceReviews}</td>
                <td className="px-4 py-3">{officer.timelineActivityCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <ChartPanel title="Cases per Officer">
          <BarChartBlock data={metrics.workload.map((row) => ({ name: row.name, value: row.casesPerOfficer }))} />
        </ChartPanel>
        <ChartPanel title="Tasks per Officer">
          <BarChartBlock data={metrics.workload.map((row) => ({ name: row.name, value: row.tasksPerOfficer }))} />
        </ChartPanel>
        <ChartPanel title="Evidence Reviews per Officer">
          <BarChartBlock data={metrics.workload.map((row) => ({ name: row.name, value: row.evidenceReviewsPerOfficer }))} />
        </ChartPanel>
      </div>
    </div>
  );
}

function InvestigationsSection({ metrics }: { metrics: InvestigationAnalytics }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-4">
        <MetricBlock label="Avg Investigation Duration" value={`${metrics.averageInvestigationDurationDays} days`} />
        <MetricBlock label="Avg Evidence Per Case" value={metrics.averageEvidencePerCase.toFixed(2)} />
        <MetricBlock label="Similar Case Density" value={metrics.similarCaseDensity.toFixed(2)} />
        <MetricBlock label="Linked Entities" value={metrics.linkedEntityCounts} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Report Generation Counts">
          <BarChartBlock data={metrics.reportGenerationCounts} />
        </ChartPanel>
        <div className="grid gap-4 sm:grid-cols-2">
          <MetricBlock label="Intelligence Entities" value={metrics.intelligenceStatistics.entities} />
          <MetricBlock label="Entity Links" value={metrics.intelligenceStatistics.links} />
          <MetricBlock label="Similarity Results" value={metrics.intelligenceStatistics.similarityResults} />
          <MetricBlock label="Recommendations" value={metrics.intelligenceStatistics.recommendations} />
        </div>
      </div>
    </div>
  );
}

function CrimeSection({ metrics }: { metrics: CrimeAnalytics }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartPanel title="Monthly Crime Trends">
          <TrendChart data={metrics.monthlyCrimeTrends} />
        </ChartPanel>
        <ChartPanel title="Crime Type Distribution">
          <DistributionChart data={metrics.crimeTypeDistribution} />
        </ChartPanel>
        <ChartPanel title="Geographic Distribution">
          <BarChartBlock data={metrics.geographicDistribution} />
        </ChartPanel>
        <ChartPanel title="Priority Distribution">
          <DistributionChart data={metrics.priorityDistribution} />
        </ChartPanel>
      </div>
    </div>
  );
}

function KpiCard({ icon: Icon, label, value }: { icon: typeof BriefcaseBusiness; label: string; value: number | string }) {
  return (
    <div className="rounded border border-line bg-white p-4">
      <div className="mb-4 flex size-9 items-center justify-center rounded bg-brand text-white">
        <Icon size={18} aria-hidden="true" />
      </div>
      <p className="text-sm text-neutral-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function MetricBlock({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded border border-line bg-white p-4">
      <p className="text-sm text-neutral-600">{label}</p>
      <p className="mt-2 text-xl font-semibold">{value}</p>
    </div>
  );
}

function ChartPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded border border-line bg-white p-4">
      <h2 className="mb-4 font-semibold">{title}</h2>
      <div className="h-72">{children}</div>
    </div>
  );
}

function EmptyChart() {
  return <div className="grid h-full place-items-center text-sm text-neutral-500">No analytics data available.</div>;
}

function BarChartBlock({ data }: { data: AnalyticsPoint[] }) {
  if (!data.length) return <EmptyChart />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 30 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={52} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
        <Tooltip />
        <Bar dataKey="value" fill="#1f6f78" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function DistributionChart({ data }: { data: AnalyticsPoint[] }) {
  if (!data.length) return <EmptyChart />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={94} paddingAngle={2}>
          {data.map((item, index) => (
            <Cell key={item.name} fill={chartColors[index % chartColors.length]} />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}

function TrendChart({ data }: { data: AnalyticsPoint[] }) {
  if (!data.length) return <EmptyChart />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 30 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={52} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
        <Tooltip />
        <Line type="monotone" dataKey="value" stroke="#b64f37" strokeWidth={2} dot={{ r: 3 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

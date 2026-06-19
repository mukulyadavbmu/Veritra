import { Activity, BriefcaseBusiness, Clock, ShieldAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { analyticsApi, type OverviewAnalytics } from "../analytics/analytics.api";

export function DashboardShell() {
  const [overview, setOverview] = useState<OverviewAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    analyticsApi
      .overview()
      .then(setOverview)
      .catch((caught: Error) => setError(caught.message));
  }, []);

  const metrics = useMemo(
    () => [
      { label: "Active Cases", value: overview?.activeCases ?? 0, icon: BriefcaseBusiness },
      { label: "Evidence Records", value: overview?.evidenceCount ?? 0, icon: ShieldAlert },
      { label: "Pending Tasks", value: overview?.taskAnalytics.pendingTasks ?? 0, icon: Clock },
      { label: "Reports Generated", value: overview?.reportCount ?? 0, icon: Activity }
    ],
    [overview]
  );

  return (
    <section>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-600">Operational snapshot for authenticated investigation work.</p>
      </div>

      {error ? <p className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
      {!overview && !error ? <p className="mb-4 text-sm text-neutral-600">Loading dashboard metrics...</p> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="rounded border border-line bg-white p-4">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-neutral-600">{metric.label}</p>
                <Icon size={18} className="text-brand" aria-hidden="true" />
              </div>
              <p className="text-3xl font-semibold">{metric.value}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

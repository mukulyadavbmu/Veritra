import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle,
  ChevronRight,
  Clock,
  Link2,
  Network,
  Search
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { caseApi } from "../cases/case.api";
import type { CaseRecord } from "../cases/case.types";

type CaseWithIntelligenceSummary = CaseRecord & {
  _intelligence?: {
    built: boolean;
  };
};

export function IntelligenceDashboardPage() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    caseApi.listCases().then((data) => {
      setCases(data);
      setLoading(false);
    }).catch(console.error);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mb-4 inline-flex size-14 animate-pulse items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600">
            <Brain className="size-7 text-white" />
          </div>
          <p className="text-sm text-neutral-500">Loading intelligence hub…</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="mb-2 flex items-center gap-3">
          <div className="inline-flex size-10 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-200">
            <Brain className="size-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Intelligence Hub</h1>
            <p className="text-sm text-neutral-500">Case similarity, entity links &amp; graph relationships</p>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard icon={<Search className="size-5" />} label="Total Cases" value={String(cases.length)} color="violet" />
        <StatCard icon={<Link2 className="size-5" />} label="Linked Entities" value="–" sublabel="Run analysis to populate" color="indigo" />
        <StatCard icon={<Network className="size-5" />} label="Graph Nodes" value="–" sublabel="Run analysis to populate" color="sky" />
      </div>

      {/* Feature cards */}
      <div className="mb-8 grid gap-4 lg:grid-cols-3">
        <FeatureCard
          icon={<Search className="size-5 text-violet-600" />}
          title="Case Similarity Search"
          description="Score and rank cases by crime type, location, evidence, keywords, suspects, and timeline."
          badge="Module 8.1"
          color="violet"
        />
        <FeatureCard
          icon={<Link2 className="size-5 text-indigo-600" />}
          title="Interlinked Case Detection"
          description="Automatically detect shared persons, phones, emails, addresses, and vehicles across cases."
          badge="Module 8.2"
          color="indigo"
        />
        <FeatureCard
          icon={<Network className="size-5 text-sky-600" />}
          title="Entity Link Graph"
          description="Explore visual relationship graphs connecting cases, people, vehicles, phones, and evidence."
          badge="Module 8.3"
          color="sky"
        />
      </div>

      {/* Cases table */}
      <div className="rounded-xl border border-line bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-semibold">All Cases — Open Intelligence</h2>
          <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-600">
            {cases.length} case{cases.length !== 1 ? "s" : ""}
          </span>
        </div>
        {cases.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-neutral-500">
            No cases found. Create a case first to run intelligence analysis.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {cases.map((c) => (
              <Link
                key={c.id}
                to={`/cases/${c.caseId}`}
                state={{ activeTab: "Intelligence" }}
                className="group flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-neutral-50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <StatusDot status={c.status} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{c.title}</p>
                    <p className="text-xs text-neutral-500">
                      {c.caseId} · {c.crimeType} · {c.priority}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden text-xs text-neutral-400 sm:block">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </span>
                  <ChevronRight
                    size={16}
                    className="shrink-0 text-neutral-300 transition-colors group-hover:text-brand"
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------
// Sub-components
// ----------------------------------------------------------------

function StatCard({
  icon,
  label,
  value,
  sublabel,
  color
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel?: string;
  color: "violet" | "indigo" | "sky";
}) {
  const colorMap = {
    violet: "bg-violet-50 text-violet-600 ring-violet-100",
    indigo: "bg-indigo-50 text-indigo-600 ring-indigo-100",
    sky: "bg-sky-50 text-sky-600 ring-sky-100"
  };
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-sm">
      <div className={`mb-3 inline-flex size-9 items-center justify-center rounded-lg ring-1 ${colorMap[color]}`}>
        {icon}
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm font-medium text-neutral-700">{label}</p>
      {sublabel && <p className="mt-0.5 text-xs text-neutral-400">{sublabel}</p>}
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
  badge,
  color
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  badge: string;
  color: "violet" | "indigo" | "sky";
}) {
  const badgeMap = {
    violet: "bg-violet-50 text-violet-700 ring-violet-200",
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    sky: "bg-sky-50 text-sky-700 ring-sky-200"
  };
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div className="inline-flex size-9 items-center justify-center rounded-lg bg-neutral-50 ring-1 ring-line">
          {icon}
        </div>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${badgeMap[color]}`}>
          {badge}
        </span>
      </div>
      <p className="mb-1 font-semibold">{title}</p>
      <p className="text-sm leading-relaxed text-neutral-500">{description}</p>
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
  const map: Record<string, string> = {
    OPEN: "bg-emerald-500",
    UNDER_INVESTIGATION: "bg-amber-500",
    ON_HOLD: "bg-neutral-400",
    CLOSED: "bg-neutral-300",
    DRAFT: "bg-slate-400",
    ARCHIVED: "bg-neutral-200"
  };
  return (
    <span
      className={`block size-2 shrink-0 rounded-full ${map[status] ?? "bg-neutral-400"}`}
      title={status}
    />
  );
}

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  TrendingUp,
  Zap
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { intelligenceApi } from "./intelligence.api";
import type { SimilarCasesResponse, SimilarityFactors, SimilarityResult } from "./intelligence.types";

const FACTOR_LABELS: Record<keyof Omit<SimilarityFactors, "total">, { label: string; max: number; color: string }> = {
  crimeType:        { label: "Crime Type",     max: 30, color: "bg-violet-500" },
  location:         { label: "Location",        max: 20, color: "bg-indigo-500" },
  keywords:         { label: "Keywords",        max: 20, color: "bg-sky-500"    },
  evidenceTypes:    { label: "Evidence Types",  max: 15, color: "bg-amber-500"  },
  suspectInfo:      { label: "Suspect Info",    max: 10, color: "bg-rose-500"   },
  timelineCloseness:{ label: "Timeline",        max: 5,  color: "bg-emerald-500" }
};

type Props = { caseId: string };

export function CaseSimilarityView({ caseId }: Props) {
  const [data, setData] = useState<SimilarCasesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const result = await intelligenceApi.getSimilarCases(caseId);
      setData(result);
    } catch {
      setError("Failed to load similarity results.");
    } finally {
      setLoading(false);
    }
  }

  async function build() {
    setBuilding(true);
    setError(null);
    try {
      await intelligenceApi.build(caseId);
      await load();
    } catch {
      setError("Analysis failed. Please try again.");
      setBuilding(false);
    }
  }

  useEffect(() => { load(); }, [caseId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-neutral-400" />
      </div>
    );
  }

  const hasResults = data?.results && data.results.length > 0;

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Search size={16} className="text-neutral-400" />
          <span className="text-sm font-medium">Similar Cases</span>
          {hasResults && (
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">
              {data!.results.length} found
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={build}
          disabled={building}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {building ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Zap size={14} />
          )}
          {building ? "Analysing…" : "Run Analysis"}
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={15} />
          {error}
        </div>
      )}

      {/* Empty / not-built state */}
      {!data?.built && !error && (
        <div className="rounded-xl border border-dashed border-line bg-neutral-50 px-6 py-14 text-center">
          <div className="mb-3 inline-flex size-12 items-center justify-center rounded-full bg-violet-100">
            <TrendingUp className="size-6 text-violet-600" />
          </div>
          <p className="font-semibold">No analysis yet</p>
          <p className="mt-1 text-sm text-neutral-500">
            Click <strong>Run Analysis</strong> to score this case against all others.
          </p>
        </div>
      )}

      {/* Results */}
      {hasResults && (
        <div className="space-y-3">
          {data!.results.map((result) => (
            <SimilarCaseCard key={result.id} result={result} />
          ))}
        </div>
      )}

      {data?.built && !hasResults && !error && (
        <div className="rounded-xl border border-line bg-white px-6 py-12 text-center shadow-sm">
          <CheckCircle2 className="mx-auto mb-3 size-9 text-emerald-500" />
          <p className="font-semibold">No similar cases found</p>
          <p className="mt-1 text-sm text-neutral-500">
            This case has no scoring matches with other cases in the system.
          </p>
        </div>
      )}
    </div>
  );
}

function SimilarCaseCard({ result }: { result: SimilarityResult }) {
  const [expanded, setExpanded] = useState(false);
  const score = result.similarityScore;
  const c = result.targetCase.case;

  const scoreColor =
    score >= 70 ? "text-rose-600"
    : score >= 40 ? "text-amber-600"
    : "text-emerald-600";

  const scoreBg =
    score >= 70 ? "from-rose-500 to-rose-600"
    : score >= 40 ? "from-amber-500 to-amber-600"
    : "from-emerald-500 to-emerald-600";

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-4 p-4">
        {/* Score badge */}
        <div className={`flex shrink-0 flex-col items-center justify-center rounded-lg bg-gradient-to-br ${scoreBg} px-3 py-2 text-white shadow-sm`}>
          <span className="text-xl font-bold leading-none">{score}</span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider opacity-80">score</span>
        </div>

        {/* Case info */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs text-neutral-600">
              {c.caseId}
            </span>
            <StatusPill status={c.status} />
            <PriorityPill priority={c.priority} />
          </div>
          <p className="mt-1 truncate font-semibold">{c.title}</p>
          <p className="text-sm text-neutral-500">{c.crimeType}</p>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Link
            to={`/cases/${c.caseId}`}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-medium transition-colors hover:border-brand hover:text-brand"
          >
            Open <ArrowRight size={12} />
          </Link>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-neutral-400 hover:text-neutral-600"
          >
            {expanded ? "Hide factors" : "Show factors"}
          </button>
        </div>
      </div>

      {/* Factor breakdown */}
      {expanded && (
        <div className="border-t border-line bg-neutral-50 px-4 py-3">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Factor Breakdown
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.entries(FACTOR_LABELS) as [keyof Omit<SimilarityFactors,"total">, typeof FACTOR_LABELS[keyof typeof FACTOR_LABELS]][]).map(([key, meta]) => {
              const val = result.factors[key];
              const pct = meta.max > 0 ? (val / meta.max) * 100 : 0;
              return (
                <div key={key}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-neutral-600">{meta.label}</span>
                    <span className="font-medium tabular-nums">
                      {val}/{meta.max}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200">
                    <div
                      className={`h-full rounded-full ${meta.color} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    OPEN: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    UNDER_INVESTIGATION: "bg-amber-50 text-amber-700 ring-amber-200",
    ON_HOLD: "bg-neutral-100 text-neutral-600 ring-neutral-200",
    CLOSED: "bg-neutral-100 text-neutral-500 ring-neutral-200",
    DRAFT: "bg-slate-100 text-slate-600 ring-slate-200",
    ARCHIVED: "bg-neutral-50 text-neutral-400 ring-neutral-200"
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${map[status] ?? "bg-neutral-100"}`}>
      {status}
    </span>
  );
}

function PriorityPill({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    CRITICAL: "bg-rose-50 text-rose-700 ring-rose-200",
    HIGH: "bg-orange-50 text-orange-700 ring-orange-200",
    MEDIUM: "bg-sky-50 text-sky-700 ring-sky-200",
    LOW: "bg-neutral-100 text-neutral-600 ring-neutral-200"
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${map[priority] ?? "bg-neutral-100"}`}>
      {priority}
    </span>
  );
}

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Car,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  User
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { intelligenceApi } from "./intelligence.api";
import type { IntelligenceEntity, IntelligenceEntityType } from "./intelligence.types";

const ENTITY_ICONS: Record<IntelligenceEntityType, React.ReactNode> = {
  PERSON:   <User     size={20} />,
  PHONE:    <Phone    size={20} />,
  EMAIL:    <Mail     size={20} />,
  ADDRESS:  <MapPin   size={20} />,
  VEHICLE:  <Car      size={20} />,
  DOCUMENT: <FileText size={20} />,
  EVIDENCE: <Package  size={20} />
};

const ENTITY_COLOR: Record<IntelligenceEntityType, string> = {
  PERSON:   "from-violet-500 to-violet-700",
  PHONE:    "from-indigo-500 to-indigo-700",
  EMAIL:    "from-sky-500 to-sky-700",
  ADDRESS:  "from-amber-500 to-amber-700",
  VEHICLE:  "from-rose-500 to-rose-700",
  DOCUMENT: "from-emerald-500 to-emerald-700",
  EVIDENCE: "from-slate-500 to-slate-700"
};

export function EntityExplorerPage() {
  const { entityId } = useParams<{ entityId: string }>();
  const [entity, setEntity] = useState<IntelligenceEntity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!entityId) return;
    setLoading(true);
    intelligenceApi
      .getEntity(entityId)
      .then(setEntity)
      .catch(() => setError("Entity not found or failed to load."))
      .finally(() => setLoading(false));
  }, [entityId]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-7 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (error || !entity) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <AlertCircle className="mx-auto mb-4 size-10 text-red-400" />
        <p className="font-semibold">{error ?? "Entity not found."}</p>
        <Link
          to="/intelligence"
          className="mt-4 inline-flex items-center gap-1.5 text-sm text-brand hover:underline"
        >
          <ArrowLeft size={14} /> Back to Intelligence Hub
        </Link>
      </div>
    );
  }

  const cfg = ENTITY_COLOR[entity.entityType] ?? "from-slate-500 to-slate-700";
  const confidence = Math.round(entity.confidenceScore * 100);

  // Deduplicate linked cases by caseId
  const uniqueCases = new Map<string, (typeof entity.links)[0]>();
  for (const link of entity.links) {
    if (!uniqueCases.has(link.case.caseId)) {
      uniqueCases.set(link.case.caseId, link);
    }
  }
  const linkedCases = [...uniqueCases.values()];

  return (
    <div className="mx-auto max-w-3xl">
      {/* Back */}
      <Link
        to="/intelligence"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-neutral-900"
      >
        <ArrowLeft size={14} /> Intelligence Hub
      </Link>

      {/* Entity header */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className={`bg-gradient-to-br ${cfg} px-6 py-8`}>
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-sm">
            {ENTITY_ICONS[entity.entityType]}
          </div>
          <p className="text-sm font-medium text-white/70">{entity.entityType}</p>
          <h1 className="mt-1 text-2xl font-bold text-white">
            {entity.label || entity.value}
          </h1>
          {entity.label && entity.label !== entity.value && (
            <p className="mt-0.5 font-mono text-sm text-white/70">{entity.value}</p>
          )}
        </div>

        <div className="grid grid-cols-3 divide-x divide-line border-t border-line">
          <div className="px-5 py-4">
            <p className="text-xs text-neutral-500">Confidence</p>
            <p className="mt-0.5 text-lg font-bold">{confidence}%</p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-neutral-500">Linked Cases</p>
            <p className="mt-0.5 text-lg font-bold">{linkedCases.length}</p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-neutral-500">First Seen</p>
            <p className="mt-0.5 text-sm font-semibold">
              {new Date(entity.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {/* Linked cases */}
      <div className="rounded-xl border border-line bg-white shadow-sm">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-semibold">Linked Cases</h2>
          <p className="text-sm text-neutral-500">
            All cases where this entity appears
          </p>
        </div>

        {linkedCases.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-neutral-500">
            No linked cases found.
          </div>
        ) : (
          <div className="divide-y divide-line">
            {linkedCases.map((link) => {
              const c = link.case;
              return (
                <Link
                  key={link.id}
                  to={`/cases/${c.caseId}`}
                  className="group flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-neutral-50"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs text-neutral-600">
                        {c.caseId}
                      </span>
                      <StatusPill status={c.status} />
                    </div>
                    <p className="mt-1 font-medium">{c.title}</p>
                    <p className="text-xs text-neutral-500">
                      {c.crimeType} · via {link.linkReason.replace(/_/g, " ")}
                    </p>
                  </div>
                  <ArrowRight
                    size={16}
                    className="shrink-0 text-neutral-300 transition-colors group-hover:text-brand"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    OPEN:               "bg-emerald-50 text-emerald-700 ring-emerald-200",
    UNDER_INVESTIGATION:"bg-amber-50 text-amber-700 ring-amber-200",
    ON_HOLD:            "bg-neutral-100 text-neutral-600 ring-neutral-200",
    CLOSED:             "bg-neutral-100 text-neutral-500 ring-neutral-200",
    DRAFT:              "bg-slate-100 text-slate-600 ring-slate-200"
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${map[status] ?? "bg-neutral-100"}`}>
      {status}
    </span>
  );
}

import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Link2,
  Loader2,
  MapPin,
  Phone,
  Mail,
  User,
  Car,
  FileText,
  Package,
  Zap
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { intelligenceApi } from "./intelligence.api";
import type { EntityLinkRow, IntelligenceEntityType } from "./intelligence.types";

const ENTITY_CONFIG: Record<IntelligenceEntityType, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  PERSON:   { label: "Persons",   icon: <User   size={14} />, color: "text-violet-600",  bg: "bg-violet-50  ring-violet-200"  },
  PHONE:    { label: "Phones",    icon: <Phone  size={14} />, color: "text-indigo-600",  bg: "bg-indigo-50  ring-indigo-200"  },
  EMAIL:    { label: "Emails",    icon: <Mail   size={14} />, color: "text-sky-600",     bg: "bg-sky-50     ring-sky-200"     },
  ADDRESS:  { label: "Addresses", icon: <MapPin size={14} />, color: "text-amber-600",   bg: "bg-amber-50   ring-amber-200"   },
  VEHICLE:  { label: "Vehicles",  icon: <Car    size={14} />, color: "text-rose-600",    bg: "bg-rose-50    ring-rose-200"    },
  DOCUMENT: { label: "Documents", icon: <FileText size={14}/>, color: "text-emerald-600", bg: "bg-emerald-50 ring-emerald-200" },
  EVIDENCE: { label: "Evidence",  icon: <Package size={14}/>, color: "text-neutral-600", bg: "bg-neutral-50 ring-neutral-200" }
};

type Props = { caseId: string };

export function EntityLinksView({ caseId }: Props) {
  const [links, setLinks] = useState<EntityLinkRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const result = await intelligenceApi.getCaseLinks(caseId);
      setLinks(result);
    } catch {
      setError("Failed to load entity links.");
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

  // Group links by entity type
  const grouped = links.reduce<Partial<Record<IntelligenceEntityType, EntityLinkRow[]>>>(
    (acc, link) => {
      const t = link.entity.entityType;
      if (!acc[t]) acc[t] = [];
      acc[t]!.push(link);
      return acc;
    },
    {}
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-neutral-400" />
      </div>
    );
  }

  const entityTypes = (Object.keys(grouped) as IntelligenceEntityType[]).sort();

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link2 size={16} className="text-neutral-400" />
          <span className="text-sm font-medium">Entity Links</span>
          {links.length > 0 && (
            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
              {links.length} link{links.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={build}
          disabled={building}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {building ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
          {building ? "Analysing…" : "Run Analysis"}
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {links.length === 0 && !error && (
        <div className="rounded-xl border border-dashed border-line bg-neutral-50 px-6 py-14 text-center">
          <div className="mb-3 inline-flex size-12 items-center justify-center rounded-full bg-indigo-100">
            <Link2 className="size-6 text-indigo-600" />
          </div>
          <p className="font-semibold">No entities extracted yet</p>
          <p className="mt-1 text-sm text-neutral-500">
            Run analysis to extract and cross-link entities from suspects, witnesses, victims, and evidence.
          </p>
        </div>
      )}

      {/* Entity type groups */}
      <div className="space-y-3">
        {entityTypes.map((type) => (
          <EntityTypeGroup
            key={type}
            type={type}
            links={grouped[type]!}
          />
        ))}
      </div>
    </div>
  );
}

function EntityTypeGroup({ type, links }: { type: IntelligenceEntityType; links: EntityLinkRow[] }) {
  const [open, setOpen] = useState(true);
  const cfg = ENTITY_CONFIG[type];

  // Deduplicate by entityId
  const uniqueEntities = new Map<string, EntityLinkRow>();
  for (const link of links) {
    if (!uniqueEntities.has(link.entityId)) {
      uniqueEntities.set(link.entityId, link);
    }
  }

  const entities = [...uniqueEntities.values()];
  const crossCaseCount = entities.filter(e => e.entity.links.length > 0).length;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-neutral-50"
      >
        <div className="flex items-center gap-3">
          <span className={`inline-flex size-7 items-center justify-center rounded-md ring-1 ${cfg.bg} ${cfg.color}`}>
            {cfg.icon}
          </span>
          <span className="font-medium">{cfg.label}</span>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
            {entities.length}
          </span>
          {crossCaseCount > 0 && (
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">
              {crossCaseCount} cross-case
            </span>
          )}
        </div>
        {open ? <ChevronDown size={16} className="text-neutral-400" /> : <ChevronRight size={16} className="text-neutral-400" />}
      </button>

      {open && (
        <div className="divide-y divide-line border-t border-line">
          {entities.map((link) => (
            <EntityRow key={link.entityId} link={link} />
          ))}
        </div>
      )}
    </div>
  );
}

function EntityRow({ link }: { link: EntityLinkRow }) {
  const [expanded, setExpanded] = useState(false);
  const entity = link.entity;
  const relatedCases = entity.links;
  const confidence = Math.round(entity.confidenceScore * 100);

  return (
    <div>
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Confidence indicator */}
          <div className="relative flex size-8 shrink-0 items-center justify-center">
            <svg className="absolute -rotate-90" width="32" height="32">
              <circle cx="16" cy="16" r="12" fill="none" stroke="#f3f4f6" strokeWidth="3" />
              <circle
                cx="16" cy="16" r="12" fill="none"
                stroke={confidence >= 90 ? "#10b981" : confidence >= 70 ? "#f59e0b" : "#94a3b8"}
                strokeWidth="3"
                strokeDasharray={`${(confidence / 100) * 75.4} 75.4`}
              />
            </svg>
            <span className="relative text-[9px] font-bold">{confidence}%</span>
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{entity.label || entity.value}</p>
            <p className="text-xs text-neutral-400">{link.linkReason.replace(/_/g, " ")} · {link.edgeType}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {relatedCases.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100"
            >
              {relatedCases.length} other case{relatedCases.length !== 1 ? "s" : ""}
              {expanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
            </button>
          )}
          <Link
            to={`/intelligence/entities/${entity.id}`}
            className="inline-flex size-7 items-center justify-center rounded-md border border-line text-neutral-400 hover:text-brand"
          >
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* Related cases */}
      {expanded && relatedCases.length > 0 && (
        <div className="border-t border-line bg-neutral-50 px-4 py-2">
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Also appears in
          </p>
          <div className="flex flex-wrap gap-1.5">
            {relatedCases.map((rel) => (
              <Link
                key={rel.id}
                to={`/cases/${rel.case.caseId}`}
                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                {rel.case.caseId}
                <ArrowRight size={10} />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

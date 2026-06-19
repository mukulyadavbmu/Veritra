import "@xyflow/react/dist/style.css";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps
} from "@xyflow/react";
import { AlertCircle, Loader2, Network, RefreshCw, Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { intelligenceApi } from "./intelligence.api";
import type { GraphEdge, GraphNode, IntelligenceEntityType } from "./intelligence.types";

// ----------------------------------------------------------------
// Node color/style config
// ----------------------------------------------------------------

type NodeType = "CASE" | IntelligenceEntityType;

const NODE_CONFIG: Record<string, { bg: string; border: string; text: string; label: string }> = {
  CASE:     { bg: "#4f46e5", border: "#3730a3", text: "#ffffff", label: "CASE"     },
  PERSON:   { bg: "#7c3aed", border: "#6d28d9", text: "#ffffff", label: "PERSON"   },
  PHONE:    { bg: "#2563eb", border: "#1d4ed8", text: "#ffffff", label: "PHONE"    },
  EMAIL:    { bg: "#0891b2", border: "#0e7490", text: "#ffffff", label: "EMAIL"    },
  ADDRESS:  { bg: "#d97706", border: "#b45309", text: "#ffffff", label: "ADDRESS"  },
  VEHICLE:  { bg: "#dc2626", border: "#b91c1c", text: "#ffffff", label: "VEHICLE"  },
  DOCUMENT: { bg: "#059669", border: "#047857", text: "#ffffff", label: "DOC"      },
  EVIDENCE: { bg: "#64748b", border: "#475569", text: "#ffffff", label: "EVIDENCE" }
};

// ----------------------------------------------------------------
// Custom node component
// ----------------------------------------------------------------

function IntelNode({ data }: NodeProps) {
  const cfg = NODE_CONFIG[data.type as string] ?? NODE_CONFIG.EVIDENCE;
  const isFocus = (data.metadata as { isFocusNode?: boolean })?.isFocusNode;

  return (
    <div
      className="group relative"
      style={{
        minWidth: 120,
        maxWidth: 200
      }}
    >
      <Handle type="target" position={Position.Top} className="!border-0 !bg-transparent" />
      <div
        style={{
          background: cfg.bg,
          border: `2px solid ${cfg.border}`,
          boxShadow: isFocus ? `0 0 0 3px ${cfg.bg}40, 0 4px 20px ${cfg.bg}60` : "0 2px 8px rgba(0,0,0,0.15)"
        }}
        className="rounded-xl px-3 py-2 text-center"
      >
        <p
          style={{ color: `${cfg.text}80` }}
          className="mb-0.5 text-[9px] font-bold uppercase tracking-widest"
        >
          {cfg.label}
        </p>
        <p
          style={{ color: cfg.text }}
          className="truncate text-xs font-semibold"
          title={String(data.label)}
        >
          {String(data.label)}
        </p>
        {(data.metadata as { confidenceScore?: number })?.confidenceScore !== undefined && (
          <p style={{ color: `${cfg.text}70` }} className="mt-0.5 text-[9px]">
            {Math.round(((data.metadata as { confidenceScore: number }).confidenceScore) * 100)}% conf
          </p>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} className="!border-0 !bg-transparent" />
    </div>
  );
}

const nodeTypes = { intelNode: IntelNode };

// ----------------------------------------------------------------
// Layout helper — simple layered radial layout
// ----------------------------------------------------------------

function layoutNodes(rawNodes: GraphNode[], rawEdges: GraphEdge[]): Node[] {
  const CASE_NODES: Node[] = [];
  const ENTITY_NODES: Node[] = [];

  rawNodes.forEach((n) => {
    if (n.type === "CASE") {
      CASE_NODES.push({
        id: n.id,
        type: "intelNode",
        data: { ...n },
        position: { x: 0, y: 0 }
      });
    } else {
      ENTITY_NODES.push({
        id: n.id,
        type: "intelNode",
        data: { ...n },
        position: { x: 0, y: 0 }
      });
    }
  });

  // Focus case first
  const focusIdx = CASE_NODES.findIndex(
    (n) => (n.data?.metadata as { isFocusNode?: boolean })?.isFocusNode
  );
  const focusNode = focusIdx >= 0 ? CASE_NODES.splice(focusIdx, 1)[0] : null;

  const positioned: Node[] = [];

  if (focusNode) {
    positioned.push({ ...focusNode, position: { x: 0, y: 0 } });
  }

  // Entities in a radial ring around the focus
  const entityRadius = 280;
  ENTITY_NODES.forEach((n, i) => {
    const angle = (i / ENTITY_NODES.length) * 2 * Math.PI - Math.PI / 2;
    positioned.push({
      ...n,
      position: {
        x: Math.cos(angle) * entityRadius,
        y: Math.sin(angle) * entityRadius
      }
    });
  });

  // Other case nodes in an outer ring
  const caseRadius = 520;
  CASE_NODES.forEach((n, i) => {
    const angle = (i / Math.max(CASE_NODES.length, 1)) * 2 * Math.PI - Math.PI / 2;
    positioned.push({
      ...n,
      position: {
        x: Math.cos(angle) * caseRadius,
        y: Math.sin(angle) * caseRadius
      }
    });
  });

  return positioned;
}

function toFlowEdges(rawEdges: GraphEdge[]): Edge[] {
  const edgeColors: Record<string, string> = {
    OWNS:             "#7c3aed",
    ASSOCIATED_WITH:  "#2563eb",
    APPEARS_IN:       "#059669",
    LINKED_TO:        "#dc2626"
  };

  return rawEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    animated: e.edgeType === "LINKED_TO",
    markerEnd: { type: MarkerType.ArrowClosed, color: edgeColors[e.edgeType] ?? "#64748b" },
    style: {
      stroke: edgeColors[e.edgeType] ?? "#94a3b8",
      strokeWidth: 1.5
    },
    labelStyle: { fontSize: 9, fill: "#64748b", fontWeight: 600 },
    labelBgStyle: { fill: "#ffffff", fillOpacity: 0.9 }
  }));
}

// ----------------------------------------------------------------
// Main component
// ----------------------------------------------------------------

type Props = { caseId: string };

export function GraphView({ caseId }: Props) {
  const [loading, setLoading] = useNodesState<Node>([]);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [status, setStatus] = useMemo(
    () => [{ loading: true, error: null as string | null, cached: false, nodeCount: 0, edgeCount: 0 },
           (_: unknown) => {}] as const,
    []
  );
  const [graphStatus, setGraphStatus] = useGraphStatus();

  async function load() {
    setGraphStatus((s: GraphStatus) => ({ ...s, loading: true, error: null }));
    try {
      const result = await intelligenceApi.getGraph(caseId);
      const flowNodes = layoutNodes(result.nodes, result.edges);
      const flowEdges = toFlowEdges(result.edges);
      setNodes(flowNodes);
      setEdges(flowEdges);
      setGraphStatus((s: GraphStatus) => ({
        ...s,
        loading: false,
        cached: result.cached,
        nodeCount: result.nodeCount,
        edgeCount: result.edgeCount
      }));
    } catch {
      setGraphStatus((s: GraphStatus) => ({ ...s, loading: false, error: "Failed to load graph." }));
    }
  }

  async function build() {
    setGraphStatus((s: GraphStatus) => ({ ...s, loading: true, error: null }));
    try {
      await intelligenceApi.build(caseId);
      await load();
    } catch {
      setGraphStatus((s: GraphStatus) => ({ ...s, loading: false, error: "Analysis failed." }));
    }
  }

  useEffect(() => { load(); }, [caseId]);

  if (graphStatus.loading) {
    return (
      <div className="flex h-[480px] items-center justify-center rounded-xl border border-line bg-neutral-50">
        <div className="text-center">
          <Loader2 className="mx-auto mb-3 size-7 animate-spin text-neutral-400" />
          <p className="text-sm text-neutral-500">Loading graph…</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Network size={15} className="text-neutral-400" />
            <span className="text-sm font-medium">Graph View</span>
          </div>
          {nodes.length > 0 && (
            <div className="flex gap-1.5">
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200">
                {graphStatus.nodeCount} nodes
              </span>
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
                {graphStatus.edgeCount} edges
              </span>
              {graphStatus.cached && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                  cached
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium hover:bg-neutral-50"
          >
            <RefreshCw size={12} /> Refresh
          </button>
          <button
            type="button"
            onClick={build}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Zap size={14} /> Run Analysis
          </button>
        </div>
      </div>

      {graphStatus.error && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={15} /> {graphStatus.error}
        </div>
      )}

      {/* Graph canvas */}
      {nodes.length === 0 ? (
        <div className="flex h-[480px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-neutral-50 text-center">
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-full bg-indigo-100">
            <Network className="size-7 text-indigo-600" />
          </div>
          <p className="font-semibold">No graph data yet</p>
          <p className="mt-1 max-w-xs text-sm text-neutral-500">
            Click <strong>Run Analysis</strong> to extract entities and build the relationship graph for this case.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line shadow-sm" style={{ height: 520 }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.15}
            maxZoom={2}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#e5e7eb" />
            <Controls showInteractive={false} />
            <MiniMap
              nodeColor={(n) => {
                const t = n.data?.type as string;
                return NODE_CONFIG[t]?.bg ?? "#64748b";
              }}
              maskColor="rgba(255,255,255,0.85)"
              style={{ border: "1px solid #e5e7eb", borderRadius: 8 }}
            />
          </ReactFlow>
        </div>
      )}

      {/* Legend */}
      {nodes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(NODE_CONFIG).map(([type, cfg]) => (
            <span key={type} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium">
              <span className="size-2 rounded-full" style={{ background: cfg.bg }} />
              {type}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

type GraphStatus = {
  loading: boolean;
  error: string | null;
  cached: boolean;
  nodeCount: number;
  edgeCount: number;
};

// Simple graph status hook to avoid useState complexity with closures
function useGraphStatus() {
  const [state, setState] = useState<GraphStatus>({
    loading: true,
    error: null,
    cached: false,
    nodeCount: 0,
    edgeCount: 0
  });
  return [state, setState] as const;
}

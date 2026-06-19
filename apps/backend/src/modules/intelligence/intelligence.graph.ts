/**
 * Graph builder — assembles graph data (nodes + edges) from entity links.
 *
 * Node types:  CASE | PERSON | PHONE | EMAIL | ADDRESS | VEHICLE | DOCUMENT | EVIDENCE
 * Edge types:  OWNS | ASSOCIATED_WITH | APPEARS_IN | LINKED_TO
 */

export type GraphNode = {
  id: string;
  type: string;
  label: string;
  metadata?: Record<string, unknown>;
};

export type GraphEdge = {
  id: string;
  source: string;
  target: string;
  edgeType: string;
  label: string;
};

export type GraphData = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

type CaseMini = {
  id: string;
  caseId: string;
  title: string;
  crimeType: string;
};

type RelatedCaseMini = {
  caseId: string;
  case: {
    caseId: string;
    title: string;
    crimeType: string;
    status: string;
    priority: string;
  };
};

type EntityLinkRow = {
  entityId: string;
  edgeType: string;
  linkReason: string;
  entity: {
    id: string;
    entityType: string;
    value: string;
    label?: string | null;
    confidenceScore: number;
    links: RelatedCaseMini[];
  };
};

export function buildGraphData(
  currentCase: CaseMini,
  entityLinks: EntityLinkRow[]
): GraphData {
  const nodes = new Map<string, GraphNode>();
  const edges = new Map<string, GraphEdge>();

  // Central case node
  const caseNodeId = `case:${currentCase.id}`;
  nodes.set(caseNodeId, {
    id: caseNodeId,
    type: "CASE",
    label: currentCase.caseId,
    metadata: {
      title: currentCase.title,
      crimeType: currentCase.crimeType,
      isFocusNode: true
    }
  });

  for (const link of entityLinks) {
    const entity = link.entity;
    const entityNodeId = `entity:${entity.id}`;

    // Entity node
    if (!nodes.has(entityNodeId)) {
      nodes.set(entityNodeId, {
        id: entityNodeId,
        type: entity.entityType,
        label: entity.label || entity.value,
        metadata: {
          value: entity.value,
          confidenceScore: entity.confidenceScore,
          entityType: entity.entityType
        }
      });
    }

    // Edge: current case → entity
    const caseToEntityId = `${caseNodeId}→${entityNodeId}:${link.linkReason}`;
    if (!edges.has(caseToEntityId)) {
      edges.set(caseToEntityId, {
        id: caseToEntityId,
        source: caseNodeId,
        target: entityNodeId,
        edgeType: link.edgeType,
        label: link.edgeType
      });
    }

    // Related cases reachable through this entity
    for (const rel of entity.links) {
      // Avoid adding the same case twice by different entity paths
      const relCaseNodeId = `case:${rel.caseId}`;

      if (!nodes.has(relCaseNodeId)) {
        nodes.set(relCaseNodeId, {
          id: relCaseNodeId,
          type: "CASE",
          label: rel.case.caseId,
          metadata: {
            title: rel.case.title,
            crimeType: rel.case.crimeType,
            status: rel.case.status,
            priority: rel.case.priority,
            isFocusNode: false
          }
        });
      }

      // Edge: entity → related case
      const entityToCaseId = `${entityNodeId}→${relCaseNodeId}`;
      if (!edges.has(entityToCaseId)) {
        edges.set(entityToCaseId, {
          id: entityToCaseId,
          source: entityNodeId,
          target: relCaseNodeId,
          edgeType: "LINKED_TO",
          label: "LINKED_TO"
        });
      }
    }
  }

  return {
    nodes: [...nodes.values()],
    edges: [...edges.values()]
  };
}

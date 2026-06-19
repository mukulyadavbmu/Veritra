// ================================================================
// Intelligence Hub — TypeScript types (frontend)
// ================================================================

export type IntelligenceEntityType =
  | "PERSON"
  | "PHONE"
  | "EMAIL"
  | "ADDRESS"
  | "VEHICLE"
  | "DOCUMENT"
  | "EVIDENCE";

export type EdgeType =
  | "OWNS"
  | "ASSOCIATED_WITH"
  | "APPEARS_IN"
  | "LINKED_TO";

// ----------------------------------------------------------------
// Case Similarity
// ----------------------------------------------------------------

export type SimilarityFactors = {
  crimeType: number;
  location: number;
  evidenceTypes: number;
  keywords: number;
  suspectInfo: number;
  timelineCloseness: number;
  total: number;
};

export type SimilarCaseMini = {
  caseId: string;
  title: string;
  crimeType: string;
  status: string;
  priority: string;
  createdAt: string;
  location: { address?: string; city?: string; state?: string };
};

export type SimilarityResult = {
  id: string;
  sourceCaseId: string;
  targetCaseId: string;
  similarityScore: number;
  factors: SimilarityFactors;
  computedAt: string;
  targetCase: {
    id: string;
    case: SimilarCaseMini;
  };
};

export type SimilarCasesResponse = {
  built: boolean;
  results: SimilarityResult[];
};

// ----------------------------------------------------------------
// Entity Links
// ----------------------------------------------------------------

export type IntelligenceEntity = {
  id: string;
  entityType: IntelligenceEntityType;
  value: string;
  label?: string;
  confidenceScore: number;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  links: EntityLinkWithCase[];
};

export type EntityLinkWithCase = {
  id: string;
  entityId: string;
  caseId: string;
  linkReason: string;
  edgeType: EdgeType;
  sourceTable: string;
  sourceId: string;
  createdAt: string;
  case: SimilarCaseMini;
};

export type EntityLinkRow = {
  id: string;
  entityId: string;
  caseId: string;
  linkReason: string;
  edgeType: EdgeType;
  sourceTable: string;
  sourceId: string;
  createdAt: string;
  entity: IntelligenceEntity;
};

// ----------------------------------------------------------------
// Graph
// ----------------------------------------------------------------

export type GraphNode = {
  id: string;
  type: string;
  label: string;
  metadata?: {
    title?: string;
    crimeType?: string;
    status?: string;
    priority?: string;
    value?: string;
    confidenceScore?: number;
    entityType?: string;
    isFocusNode?: boolean;
  };
};

export type GraphEdge = {
  id: string;
  source: string;
  target: string;
  edgeType: EdgeType;
  label: string;
};

export type GraphResponse = {
  cached: boolean;
  builtAt: string;
  expiresAt?: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  nodeCount: number;
  edgeCount: number;
};

// ----------------------------------------------------------------
// Build result
// ----------------------------------------------------------------

export type BuildResult = {
  caseId: string;
  similarCasesFound: number;
  entitiesExtracted: number;
  graphNodes: number;
  graphEdges: number;
};

// ----------------------------------------------------------------
// Recommendations
// ----------------------------------------------------------------

export type InvestigationRecommendation = {
  id: string;
  caseId: string;
  title: string;
  description?: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
};

export type PublicSourceType =
  | "PUBLIC_NEWS_MENTION"
  | "PUBLIC_COURT_MENTION"
  | "PUBLIC_REGISTRY"
  | "PUBLIC_DIRECTORY"
  | "PUBLIC_DOCUMENT";

export type PublicResultStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED";
export type PublicReportStatus = "DRAFT" | "OFFICER_REVIEWED" | "ATTACHED_TO_CASE";

export type PublicIntelligenceResult = {
  id: string;
  searchId: string;
  sourceName: string;
  sourceUrl: string;
  sourceType: PublicSourceType;
  retrievedAt: string;
  confidenceScore: number;
  title?: string;
  summary?: string;
  extractedEntities?: Record<string, unknown>;
  matchConfidence: number;
  matchReasons: string[];
  conflictingSignals: string[];
  reviewStatus: PublicResultStatus;
  reviewNotes?: string;
};

export type PublicIntelligenceSearch = {
  id: string;
  caseId?: string;
  name?: string;
  phoneNumber?: string;
  email?: string;
  username?: string;
  vehicleNumber?: string;
  alias?: string;
  location?: string;
  searchedAt: string;
  results: PublicIntelligenceResult[];
  reports: PublicIntelligenceReport[];
  case?: SimilarCaseMini;
};

export type PublicIntelligenceReport = {
  id: string;
  caseId?: string;
  searchId: string;
  generatedAt: string;
  status: PublicReportStatus;
  personSummary: Record<string, unknown>;
  knownAliases: string[];
  connectedEntities: Record<string, unknown>;
  relatedCases: unknown[];
  publicMentions: unknown[];
  confidenceNotes: string[];
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  riskFactors: string[];
  sourcesUsed: unknown[];
  confidenceScores: unknown[];
  officerReviewStatus: PublicReportStatus;
  attachedAt?: string;
};

export type CreatePublicSearchPayload = {
  caseId?: string;
  name?: string;
  phoneNumber?: string;
  email?: string;
  username?: string;
  vehicleNumber?: string;
  alias?: string;
  location?: string;
  sources: Array<{
    sourceName: string;
    sourceUrl: string;
    sourceType: PublicSourceType;
    title?: string;
    summary?: string;
    extractedEntities?: Record<string, unknown>;
  }>;
};

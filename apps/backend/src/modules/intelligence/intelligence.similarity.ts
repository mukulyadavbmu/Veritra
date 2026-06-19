/**
 * Deterministic similarity scoring engine.
 * Scores two case index records across 6 weighted factors (max 100 pts).
 *
 * Factor weights:
 *   Crime Type match  — 30 pts  (exact string match)
 *   Location          — 20 pts  (city=20, state-only=10)
 *   Evidence Types    — 15 pts  (Jaccard coefficient × 15)
 *   Keywords          — 20 pts  (Jaccard coefficient × 20)
 *   Suspect info      — 10 pts  (name match=6, phone match=4)
 *   Timeline          —  5 pts  (≤30d=5, ≤90d=3, ≤365d=2)
 */

export type SimilarityFactors = {
  crimeType: number;
  location: number;
  evidenceTypes: number;
  keywords: number;
  suspectInfo: number;
  timelineCloseness: number;
  total: number;
};

export type SimilarityIndexRecord = {
  id: string;
  caseId: string;
  crimeType: string;
  keywords: string[];
  locationCity?: string | null;
  locationState?: string | null;
  evidenceTypes: string[];
  suspectNames: string[];
  suspectPhones: string[];
  caseDate: Date;
  case: { caseId: string; title: string; status: string; priority: string };
};

export type SimilarityResult = {
  sourceCaseId: string;
  targetCaseId: string;
  similarityScore: number;
  factors: SimilarityFactors;
};

// ----------------------------------------------------------------
// Internal helpers
// ----------------------------------------------------------------

function jaccardCoefficient(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  const setA = new Set(a.map((s) => s.toLowerCase().trim()));
  const setB = new Set(b.map((s) => s.toLowerCase().trim()));
  const intersection = [...setA].filter((x) => setB.has(x)).length;
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

function scoreCrimeType(a: string, b: string): number {
  return a.toLowerCase().trim() === b.toLowerCase().trim() ? 30 : 0;
}

function scoreLocation(
  aCity: string | null | undefined,
  aState: string | null | undefined,
  bCity: string | null | undefined,
  bState: string | null | undefined
): number {
  const normalize = (s: string | null | undefined) => (s ?? "").toLowerCase().trim();
  const ac = normalize(aCity);
  const bc = normalize(bCity);
  const as_ = normalize(aState);
  const bs = normalize(bState);

  if (ac && bc && ac === bc) return 20;
  if (as_ && bs && as_ === bs) return 10;
  return 0;
}

function scoreEvidenceTypes(a: string[], b: string[]): number {
  return Math.round(jaccardCoefficient(a, b) * 15);
}

function scoreKeywords(a: string[], b: string[]): number {
  return Math.round(jaccardCoefficient(a, b) * 20);
}

function scoreSuspectInfo(
  aNames: string[],
  aPhones: string[],
  bNames: string[],
  bPhones: string[]
): number {
  const normalizePhone = (p: string) => p.replace(/[\s\-().]/g, "");
  const aPhonesN = aPhones.map(normalizePhone);
  const bPhonesN = bPhones.map(normalizePhone);

  const nameMatch = aNames.some((n) =>
    bNames.some((m) => m.toLowerCase() === n.toLowerCase())
  );
  const phoneMatch = aPhonesN.some((p) => bPhonesN.includes(p));

  let score = 0;
  if (nameMatch) score += 6;
  if (phoneMatch) score += 4;
  return Math.min(score, 10);
}

function scoreTimeline(dateA: Date, dateB: Date): number {
  const diffDays =
    Math.abs(dateA.getTime() - dateB.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays <= 30) return 5;
  if (diffDays <= 90) return 3;
  if (diffDays <= 365) return 2;
  return 0;
}

// ----------------------------------------------------------------
// Public API
// ----------------------------------------------------------------

export function computeSimilarity(
  source: SimilarityIndexRecord,
  target: SimilarityIndexRecord
): SimilarityResult {
  const crimeType = scoreCrimeType(source.crimeType, target.crimeType);
  const location = scoreLocation(
    source.locationCity,
    source.locationState,
    target.locationCity,
    target.locationState
  );
  const evidenceTypes = scoreEvidenceTypes(
    source.evidenceTypes,
    target.evidenceTypes
  );
  const keywords = scoreKeywords(source.keywords, target.keywords);
  const suspectInfo = scoreSuspectInfo(
    source.suspectNames,
    source.suspectPhones,
    target.suspectNames,
    target.suspectPhones
  );
  const timelineCloseness = scoreTimeline(source.caseDate, target.caseDate);
  const total =
    crimeType +
    location +
    evidenceTypes +
    keywords +
    suspectInfo +
    timelineCloseness;

  return {
    sourceCaseId: source.id,
    targetCaseId: target.id,
    similarityScore: Math.min(total, 100),
    factors: {
      crimeType,
      location,
      evidenceTypes,
      keywords,
      suspectInfo,
      timelineCloseness,
      total: Math.min(total, 100)
    }
  };
}

/**
 * Compute similarities from one source against all others.
 * Returns top 20, sorted descending, score > 0 only.
 */
export function computeAllSimilarities(
  source: SimilarityIndexRecord,
  allIndexes: SimilarityIndexRecord[]
): SimilarityResult[] {
  return allIndexes
    .filter((t) => t.id !== source.id)
    .map((t) => computeSimilarity(source, t))
    .filter((r) => r.similarityScore > 0)
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, 20);
}

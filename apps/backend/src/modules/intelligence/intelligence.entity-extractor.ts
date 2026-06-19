/**
 * Entity extractor — reads structured case data and produces a flat list
 * of typed entities (PERSON, PHONE, EMAIL, ADDRESS, VEHICLE, DOCUMENT, EVIDENCE)
 * ready to be upserted into intelligence_entities + entity_links.
 *
 * Confidence scores:
 *   1.0  — direct structured field (phone, evidenceId)
 *   0.95 — email from metadata
 *   0.90 — person name / vehicle from metadata
 *   0.85 — address / victim name
 *   0.80 — witness name / address
 */

import type { IntelligenceEntityType } from "@prisma/client";

export type ExtractedEntity = {
  entityType: IntelligenceEntityType;
  value: string;
  label?: string;
  confidenceScore: number;
  linkReason: string;
  edgeType: string;
  sourceTable: string;
  sourceId: string;
};

type PersonLike = {
  id: string;
  fullName: string;
  phone?: string | null;
  address?: string | null;
  metadata?: unknown;
};

type EvidenceLike = {
  id: string;
  evidenceId: string;
  title: string;
  evidenceType: string;
};

export type CaseDataForExtraction = {
  suspects: PersonLike[];
  witnesses: PersonLike[];
  victims: PersonLike[];
  evidence: EvidenceLike[];
};

// ----------------------------------------------------------------
// Internal helpers
// ----------------------------------------------------------------

function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-().+]/g, "");
}

function getMetaString(metadata: unknown, ...keys: string[]): string | undefined {
  if (!metadata || typeof metadata !== "object") return undefined;
  const m = metadata as Record<string, unknown>;
  for (const key of keys) {
    const v = m[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

// ----------------------------------------------------------------
// Per-source extraction functions
// ----------------------------------------------------------------

function extractFromSuspect(suspect: PersonLike): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];

  // PERSON
  entities.push({
    entityType: "PERSON",
    value: suspect.fullName.trim().toLowerCase(),
    label: suspect.fullName.trim(),
    confidenceScore: 0.9,
    linkReason: "suspect_name",
    edgeType: "ASSOCIATED_WITH",
    sourceTable: "suspects",
    sourceId: suspect.id
  });

  // PHONE
  if (suspect.phone) {
    entities.push({
      entityType: "PHONE",
      value: normalizePhone(suspect.phone),
      label: suspect.phone,
      confidenceScore: 1.0,
      linkReason: "suspect_phone",
      edgeType: "OWNS",
      sourceTable: "suspects",
      sourceId: suspect.id
    });
  }

  // ADDRESS
  if (suspect.address) {
    entities.push({
      entityType: "ADDRESS",
      value: suspect.address.trim().toLowerCase(),
      label: suspect.address.trim(),
      confidenceScore: 0.85,
      linkReason: "suspect_address",
      edgeType: "ASSOCIATED_WITH",
      sourceTable: "suspects",
      sourceId: suspect.id
    });
  }

  // EMAIL (from metadata)
  const email = getMetaString(suspect.metadata, "email", "emailAddress");
  if (email) {
    entities.push({
      entityType: "EMAIL",
      value: email.toLowerCase(),
      label: email,
      confidenceScore: 0.95,
      linkReason: "suspect_email",
      edgeType: "OWNS",
      sourceTable: "suspects",
      sourceId: suspect.id
    });
  }

  // VEHICLE (from metadata — plate, vehicle description, etc.)
  const vehicle = getMetaString(
    suspect.metadata,
    "vehiclePlate",
    "licensePlate",
    "vehicle",
    "vehicleNumber",
    "registrationNumber"
  );
  if (vehicle) {
    entities.push({
      entityType: "VEHICLE",
      value: vehicle.toUpperCase(),
      label: vehicle,
      confidenceScore: 0.9,
      linkReason: "suspect_vehicle",
      edgeType: "OWNS",
      sourceTable: "suspects",
      sourceId: suspect.id
    });
  }

  return entities;
}

function extractFromWitness(witness: PersonLike): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];

  entities.push({
    entityType: "PERSON",
    value: witness.fullName.trim().toLowerCase(),
    label: witness.fullName.trim(),
    confidenceScore: 0.8,
    linkReason: "witness_name",
    edgeType: "APPEARS_IN",
    sourceTable: "witnesses",
    sourceId: witness.id
  });

  if (witness.phone) {
    entities.push({
      entityType: "PHONE",
      value: normalizePhone(witness.phone),
      label: witness.phone,
      confidenceScore: 1.0,
      linkReason: "witness_phone",
      edgeType: "OWNS",
      sourceTable: "witnesses",
      sourceId: witness.id
    });
  }

  if (witness.address) {
    entities.push({
      entityType: "ADDRESS",
      value: witness.address.trim().toLowerCase(),
      label: witness.address.trim(),
      confidenceScore: 0.8,
      linkReason: "witness_address",
      edgeType: "APPEARS_IN",
      sourceTable: "witnesses",
      sourceId: witness.id
    });
  }

  const email = getMetaString(witness.metadata, "email", "emailAddress");
  if (email) {
    entities.push({
      entityType: "EMAIL",
      value: email.toLowerCase(),
      label: email,
      confidenceScore: 0.9,
      linkReason: "witness_email",
      edgeType: "LINKED_TO",
      sourceTable: "witnesses",
      sourceId: witness.id
    });
  }

  const vehicle = getMetaString(
    witness.metadata,
    "vehiclePlate",
    "licensePlate",
    "vehicle",
    "vehicleNumber"
  );
  if (vehicle) {
    entities.push({
      entityType: "VEHICLE",
      value: vehicle.toUpperCase(),
      label: vehicle,
      confidenceScore: 0.75,
      linkReason: "witness_vehicle",
      edgeType: "LINKED_TO",
      sourceTable: "witnesses",
      sourceId: witness.id
    });
  }

  return entities;
}

function extractFromVictim(victim: PersonLike): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];

  entities.push({
    entityType: "PERSON",
    value: victim.fullName.trim().toLowerCase(),
    label: victim.fullName.trim(),
    confidenceScore: 0.85,
    linkReason: "victim_name",
    edgeType: "APPEARS_IN",
    sourceTable: "victims",
    sourceId: victim.id
  });

  if (victim.phone) {
    entities.push({
      entityType: "PHONE",
      value: normalizePhone(victim.phone),
      label: victim.phone,
      confidenceScore: 1.0,
      linkReason: "victim_phone",
      edgeType: "LINKED_TO",
      sourceTable: "victims",
      sourceId: victim.id
    });
  }

  if (victim.address) {
    entities.push({
      entityType: "ADDRESS",
      value: victim.address.trim().toLowerCase(),
      label: victim.address.trim(),
      confidenceScore: 0.8,
      linkReason: "victim_address",
      edgeType: "APPEARS_IN",
      sourceTable: "victims",
      sourceId: victim.id
    });
  }

  const email = getMetaString(victim.metadata, "email", "emailAddress");
  if (email) {
    entities.push({
      entityType: "EMAIL",
      value: email.toLowerCase(),
      label: email,
      confidenceScore: 0.9,
      linkReason: "victim_email",
      edgeType: "LINKED_TO",
      sourceTable: "victims",
      sourceId: victim.id
    });
  }

  return entities;
}

function extractFromEvidence(ev: EvidenceLike): ExtractedEntity {
  const entityType: IntelligenceEntityType =
    ev.evidenceType === "DOCUMENT" ? "DOCUMENT" : "EVIDENCE";

  return {
    entityType,
    value: ev.evidenceId,
    label: ev.title,
    confidenceScore: 1.0,
    linkReason: "evidence_item",
    edgeType: "APPEARS_IN",
    sourceTable: "evidence",
    sourceId: ev.id
  };
}

// ----------------------------------------------------------------
// Public API
// ----------------------------------------------------------------

export function extractEntities(data: CaseDataForExtraction): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [
    ...data.suspects.flatMap(extractFromSuspect),
    ...data.witnesses.flatMap(extractFromWitness),
    ...data.victims.flatMap(extractFromVictim),
    ...data.evidence.map(extractFromEvidence)
  ];

  // Deduplicate by (entityType, value, sourceId) — keep first occurrence
  const seen = new Set<string>();
  return entities.filter((e) => {
    const key = `${e.entityType}::${e.value}::${e.sourceId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

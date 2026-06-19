export type CasePriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type CaseStatus =
  | "DRAFT"
  | "OPEN"
  | "UNDER_INVESTIGATION"
  | "ON_HOLD"
  | "CLOSED"
  | "ARCHIVED"
  | "FIR_REGISTERED"
  | "CRIME_SCENE_VISITED"
  | "EVIDENCE_COLLECTION_ONGOING"
  | "SUSPECT_IDENTIFIED"
  | "SUSPECT_ARRESTED"
  | "CHARGESHEET_PREPARED"
  | "SENT_TO_COURT"
  | "CASE_CLOSED";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type UserSummary = {
  id: string;
  fullName: string;
  email: string;
  role?: { code: string; name: string };
};

export type CaseRecord = {
  id: string;
  caseId: string;
  title: string;
  description?: string;
  crimeType: string;
  priority: CasePriority;
  status: CaseStatus;
  location: { address: string; city: string; state: string; latitude?: number; longitude?: number; coordinates?: { lat: number; lng: number } };
  complainantName?: string;
  complainantPhone?: string;
  complainantAddress?: string;
  createdAt: string;
  assignments: Array<{ id: string; user: UserSummary; status: string; roleOnCase: string }>;
  firRecords: FirRecord[];
  attachments: CaseAttachmentRecord[];
  suspects: PersonRecord[];
  witnesses: PersonRecord[];
  victims: PersonRecord[];
  notes: NoteRecord[];
  tasks: TaskRecord[];
  evidence: EvidenceRecord[];
  reports: ReportRecord[];
  missingPersons: MissingPersonRecord[];
  timelineEvents: TimelineEventRecord[];
  auditLogs: AuditLogRecord[];
};

export type PersonRecord = {
  id: string;
  fullName: string;
  phone?: string;
  address?: string;
  status: string;
  alias?: string;
  age?: number;
  gender?: string;
  description?: string;
  statement?: string;
  impactNote?: string;
};

export type NoteRecord = {
  id: string;
  title?: string;
  body: string;
  createdAt: string;
  author?: UserSummary;
};

export type TaskRecord = {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: CasePriority;
  assignedTo?: UserSummary;
  dueAt?: string;
  completedAt?: string;
};

export type TimelineEventRecord = {
  id: string;
  eventType: string;
  title: string;
  description?: string;
  occurredAt: string;
  actor?: UserSummary;
};

export type AuditLogRecord = {
  id: string;
  actionType: string;
  targetEntity: string;
  targetId?: string;
  createdAt: string;
  user?: UserSummary;
};

export type EvidenceType = "PHYSICAL" | "DIGITAL" | "DOCUMENT" | "AUDIO" | "VIDEO" | "IMAGE" | "FORENSIC";
export type EvidenceStatus =
  | "COLLECTED"
  | "STORED"
  | "SENT_TO_LAB"
  | "UNDER_ANALYSIS"
  | "SUBMITTED_TO_COURT"
  | "CLOSED";

export type EvidenceRecord = {
  id: string;
  caseId: string;
  evidenceId: string;
  title: string;
  description?: string;
  evidenceType: EvidenceType;
  status: EvidenceStatus;
  collectionTime: string;
  gpsLocation?: { lat: number; lng: number };
  storageLocation?: string;
  qrCode?: string;
  barcode?: string;
  collectionOfficer: UserSummary;
  currentHolder: UserSummary;
  files: EvidenceFileRecord[];
  hashes: EvidenceHashRecord[];
  transfers: EvidenceTransferRecord[];
};

export type EvidenceFileRecord = {
  id: string;
  mimeType: string;
  fileSize: number;
  originalFilename: string;
  storagePath: string;
  metadata?: Record<string, unknown>;
  uploadedAt: string;
  hash?: EvidenceHashRecord;
};

export type FirRecord = {
  id: string;
  firNumber: string;
  firDate: string;
  station: string;
  filedBy: string;
  documentFile?: EvidenceFileRecord;
};

export type CaseAttachmentRecord = {
  id: string;
  title: string;
  attachmentType: string;
  uploadedAt: string;
  documentFile: EvidenceFileRecord;
};

export type EvidenceHashRecord = {
  id: string;
  algorithm: string;
  hashValue: string;
  integrityStatus: string;
  authenticityStatus: string;
  metadata?: Record<string, unknown>;
  isDuplicate: boolean;
  duplicateOfHashId?: string;
  verifiedAt: string;
};

export type EvidenceTransferRecord = {
  id: string;
  fromOfficer: UserSummary;
  toOfficer: UserSummary;
  timestamp: string;
  reason: string;
  notes?: string;
};

export type ReportType =
  | "CASE_SUMMARY"
  | "EVIDENCE_REPORT"
  | "TIMELINE_REPORT"
  | "WITNESS_REPORT"
  | "OFFICER_ACTIVITY_REPORT"
  | "INVESTIGATION_REPORT"
  | "COURT_SUBMISSION_PACKAGE";

export type ReportRecord = {
  id: string;
  caseId: string;
  reportType: ReportType;
  generatedAt: string;
  status: string;
  contentJson: unknown;
  version: number;
  generator?: UserSummary;
  exports: ReportExportRecord[];
};

export type ReportExportRecord = {
  id: string;
  format: "PDF" | "JSON";
  storagePath: string;
  exportedAt: string;
  exporter?: UserSummary;
};

export type MissingPersonRecord = {
  id: string;
  fullName: string;
  age?: number;
  gender?: string;
  photoUrl?: string;
  lastKnownLocation: { address?: string; city?: string; state?: string; coordinates?: { lat: number; lng: number } };
  lastSeenAt: string;
  physicalDescription?: string;
  clothingDescription?: string;
  status: "MISSING" | "LOCATED" | "CLOSED";
  leads: Array<{ id: string; source: string; description: string; confidence: number; status: string; createdAt: string }>;
  sightings: Array<{ id: string; latitude: number; longitude: number; locationDescription: string; sightedAt: string; reportedBy: string }>;
};

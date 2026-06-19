import type { EvidenceRecord, UserSummary } from "../cases/case.types";

export type CrimeSceneSessionStatus = "STARTED" | "IN_PROGRESS" | "COMPLETED" | "SYNC_PENDING";
export type ChecklistCrimeType = "Murder" | "Theft" | "Assault" | "Missing Person" | "Fraud";

export type CrimeSceneSession = {
  id: string;
  caseId: string;
  case: { caseId: string; title: string };
  officer: UserSummary;
  crimeType: ChecklistCrimeType;
  startedAt: string;
  completedAt?: string;
  gpsLocation?: { lat: number; lng: number };
  notes?: string;
  status: CrimeSceneSessionStatus;
  checklistItems: CrimeSceneChecklistItem[];
  photos: CrimeScenePhoto[];
  voiceNotes: CrimeSceneVoiceNote[];
};

export type CrimeSceneChecklistItem = {
  id: string;
  label: string;
  sortOrder: number;
  isCompleted: boolean;
  completedAt?: string;
};

export type CrimeScenePhoto = {
  id: string;
  filename: string;
  timestamp: string;
  gpsLocation?: { lat: number; lng: number };
  notes?: string;
  evidence?: EvidenceRecord;
};

export type CrimeSceneVoiceNote = {
  id: string;
  filename: string;
  duration?: number;
  timestamp: string;
  notes?: string;
  evidence?: EvidenceRecord;
};

import { apiRequest } from "../../shared/api/http";
import type { ChecklistCrimeType, CrimeSceneSession } from "./crime-scene.types";

export const crimeSceneApi = {
  list: () => apiRequest<CrimeSceneSession[]>("/crime-scenes"),
  get: (id: string) => apiRequest<CrimeSceneSession>(`/crime-scenes/${id}`),
  start: (payload: { caseId: string; crimeType: ChecklistCrimeType; notes?: string; gpsLocation?: { lat: number; lng: number } }) =>
    apiRequest<CrimeSceneSession>("/crime-scenes", { method: "POST", body: JSON.stringify(payload) }),
  updateNotes: (id: string, payload: { notes: string; status?: string }) =>
    apiRequest<CrimeSceneSession>(`/crime-scenes/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  updateChecklistItem: (id: string, itemId: string, isCompleted: boolean) =>
    apiRequest(`/crime-scenes/${id}/checklist-items/${itemId}`, { method: "PATCH", body: JSON.stringify({ isCompleted }) }),
  uploadPhoto: (id: string, file: File, notes?: string) => {
    const body = new FormData();
    body.append("file", file);
    if (notes) body.append("notes", notes);
    return apiRequest(`/crime-scenes/${id}/photos`, { method: "POST", body });
  },
  uploadVoiceNote: (id: string, file: File, duration?: number, notes?: string) => {
    const body = new FormData();
    body.append("file", file);
    if (duration !== undefined) body.append("duration", String(duration));
    if (notes) body.append("notes", notes);
    return apiRequest(`/crime-scenes/${id}/voice-notes`, { method: "POST", body });
  },
  complete: (id: string) => apiRequest<CrimeSceneSession>(`/crime-scenes/${id}/complete`, { method: "POST" }),
  convertObservation: (id: string) => apiRequest(`/crime-scenes/${id}/observations/convert-to-evidence`, { method: "POST" }),
  convertPhoto: (photoId: string) => apiRequest(`/crime-scenes/photos/${photoId}/convert-to-evidence`, { method: "POST" }),
  convertVoiceNote: (voiceNoteId: string) => apiRequest(`/crime-scenes/voice-notes/${voiceNoteId}/convert-to-evidence`, { method: "POST" }),
  enqueueSync: (payload: { actionType: string; payload: Record<string, unknown> }) =>
    apiRequest("/crime-scenes/sync-queue", { method: "POST", body: JSON.stringify(payload) })
};

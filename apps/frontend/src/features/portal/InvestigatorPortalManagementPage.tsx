import { KeyRound, Send, UserX } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { caseApi } from "../cases/case.api";
import type { CaseRecord } from "../cases/case.types";
import { portalApi, type ManagedPortalUser } from "./portal.api";

const appointmentTypes = ["INTERVIEW", "STATEMENT", "EVIDENCE_REVIEW", "COURT_PREPARATION", "FOLLOW_UP"];

export function InvestigatorPortalManagementPage() {
  const [caseId, setCaseId] = useState("");
  const [workspace, setWorkspace] = useState<CaseRecord | null>(null);
  const [users, setUsers] = useState<ManagedPortalUser[]>([]);
  const [selectedPortalUserId, setSelectedPortalUserId] = useState("");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [grant, setGrant] = useState({ email: "", phone: "", participantType: "victim", participantId: "" });
  const [appointment, setAppointment] = useState({ type: "INTERVIEW", scheduledAt: "", location: "", notes: "" });
  const [documentRequest, setDocumentRequest] = useState({ title: "", description: "" });
  const [notice, setNotice] = useState({ title: "", message: "", type: "NOTICE" });

  async function loadCase(targetCaseId = caseId) {
    if (!targetCaseId) return;
    const [caseData, portalUsers] = await Promise.all([
      caseApi.getWorkspace(targetCaseId),
      portalApi.listCasePortalUsers(targetCaseId)
    ]);
    setWorkspace(caseData);
    setUsers(portalUsers);
    setSelectedPortalUserId(portalUsers[0]?.id ?? "");
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialCaseId = params.get("caseId");
    if (initialCaseId) {
      setCaseId(initialCaseId);
      loadCase(initialCaseId).catch(console.error);
    }
  }, []);

  async function grantAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await portalApi.grantAccess({
      caseId,
      email: grant.email,
      phone: grant.phone || undefined,
      linkedVictimId: grant.participantType === "victim" ? grant.participantId : undefined,
      linkedWitnessId: grant.participantType === "witness" ? grant.participantId : undefined
    });
    setAccessToken(response.accessToken.token);
    setGrant({ email: "", phone: "", participantType: "victim", participantId: "" });
    await loadCase();
  }

  async function createAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPortalUserId) return;
    await portalApi.createAppointment({
      caseId,
      participantId: selectedPortalUserId,
      type: appointment.type,
      scheduledAt: new Date(appointment.scheduledAt).toISOString(),
      location: appointment.location,
      notes: appointment.notes || undefined
    });
    setAppointment({ type: "INTERVIEW", scheduledAt: "", location: "", notes: "" });
    await loadCase();
  }

  async function requestDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPortalUserId) return;
    await portalApi.requestDocument({ caseId, requestedFrom: selectedPortalUserId, ...documentRequest });
    setDocumentRequest({ title: "", description: "" });
    await loadCase();
  }

  async function sendNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPortalUserId) return;
    await portalApi.sendNotice({ portalUserId: selectedPortalUserId, ...notice });
    setNotice({ title: "", message: "", type: "NOTICE" });
    await loadCase();
  }

  const participants = grant.participantType === "victim" ? workspace?.victims ?? [] : workspace?.witnesses ?? [];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-sm font-medium text-brand">Victim/Witness Portal</p>
          <h1 className="text-2xl font-semibold">Portal Management</h1>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            loadCase().catch(console.error);
          }}
        >
          <input className="rounded border border-line px-3 py-2" placeholder="CASE-2026-000123" value={caseId} onChange={(event) => setCaseId(event.target.value)} />
          <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Load Case</button>
        </form>
      </div>

      {accessToken ? (
        <div className="rounded border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Portal access token: <span className="font-mono">{accessToken}</span>
        </div>
      ) : null}

      {workspace ? (
        <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
          <form onSubmit={grantAccess} className="rounded border border-line bg-white p-4">
            <h2 className="mb-4 font-semibold">Grant Portal Access</h2>
            <select className="mb-3 w-full rounded border border-line px-3 py-2" value={grant.participantType} onChange={(event) => setGrant({ ...grant, participantType: event.target.value, participantId: "" })}>
              <option value="victim">Victim</option>
              <option value="witness">Witness</option>
            </select>
            <select className="mb-3 w-full rounded border border-line px-3 py-2" value={grant.participantId} onChange={(event) => setGrant({ ...grant, participantId: event.target.value })} required>
              <option value="">Select participant</option>
              {participants.map((person) => <option key={person.id} value={person.id}>{person.fullName}</option>)}
            </select>
            <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Email" type="email" value={grant.email} onChange={(event) => setGrant({ ...grant, email: event.target.value })} required />
            <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Phone" value={grant.phone} onChange={(event) => setGrant({ ...grant, phone: event.target.value })} />
            <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
              <KeyRound size={16} aria-hidden="true" />
              Grant Access
            </button>
          </form>

          <div className="rounded border border-line bg-white">
            <div className="border-b border-line px-4 py-3">
              <h2 className="font-semibold">Portal Users</h2>
            </div>
            {users.map((user) => (
              <div key={user.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
                <div>
                  <p className="font-medium">{user.displayName}</p>
                  <p className="text-sm text-neutral-600">{user.email} | {user.status}</p>
                  <p className="text-xs text-neutral-500">{user.documentRequests.length} document requests | {user.appointments.length} appointments</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setSelectedPortalUserId(user.id)} className="rounded border border-line px-3 py-2 text-sm">Select</button>
                  {user.status === "ACTIVE" ? (
                    <button type="button" onClick={async () => { await portalApi.revokeAccess(user.id); await loadCase(); }} className="inline-flex items-center gap-2 rounded border border-line px-3 py-2 text-sm">
                      <UserX size={16} aria-hidden="true" />
                      Revoke
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
            {users.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No portal users for this case.</p> : null}
          </div>
        </div>
      ) : null}

      {workspace && selectedPortalUserId ? (
        <div className="grid gap-4 xl:grid-cols-3">
          <form onSubmit={createAppointment} className="rounded border border-line bg-white p-4">
            <h2 className="mb-4 font-semibold">Create Appointment</h2>
            <select className="mb-3 w-full rounded border border-line px-3 py-2" value={appointment.type} onChange={(event) => setAppointment({ ...appointment, type: event.target.value })}>
              {appointmentTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
            <input className="mb-3 w-full rounded border border-line px-3 py-2" type="datetime-local" value={appointment.scheduledAt} onChange={(event) => setAppointment({ ...appointment, scheduledAt: event.target.value })} required />
            <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Location" value={appointment.location} onChange={(event) => setAppointment({ ...appointment, location: event.target.value })} required />
            <textarea className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Notes" value={appointment.notes} onChange={(event) => setAppointment({ ...appointment, notes: event.target.value })} />
            <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Create</button>
          </form>

          <form onSubmit={requestDocument} className="rounded border border-line bg-white p-4">
            <h2 className="mb-4 font-semibold">Request Document</h2>
            <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Title" value={documentRequest.title} onChange={(event) => setDocumentRequest({ ...documentRequest, title: event.target.value })} required />
            <textarea className="mb-3 min-h-24 w-full rounded border border-line px-3 py-2" placeholder="Description" value={documentRequest.description} onChange={(event) => setDocumentRequest({ ...documentRequest, description: event.target.value })} />
            <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Request</button>
          </form>

          <form onSubmit={sendNotice} className="rounded border border-line bg-white p-4">
            <h2 className="mb-4 font-semibold">Send Notice</h2>
            <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Title" value={notice.title} onChange={(event) => setNotice({ ...notice, title: event.target.value })} required />
            <textarea className="mb-3 min-h-24 w-full rounded border border-line px-3 py-2" placeholder="Message" value={notice.message} onChange={(event) => setNotice({ ...notice, message: event.target.value })} required />
            <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
              <Send size={16} aria-hidden="true" />
              Send
            </button>
          </form>
        </div>
      ) : null}
    </section>
  );
}

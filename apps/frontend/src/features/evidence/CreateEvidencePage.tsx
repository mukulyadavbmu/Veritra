import { Save } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { caseApi } from "../cases/case.api";
import type { EvidenceStatus, EvidenceType, UserSummary } from "../cases/case.types";
import { evidenceApi } from "./evidence.api";

export function CreateEvidencePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [form, setForm] = useState({
    caseId: params.get("caseId") ?? "",
    title: "",
    description: "",
    evidenceType: "PHYSICAL" as EvidenceType,
    status: "COLLECTED" as EvidenceStatus,
    collectionTime: new Date().toISOString(),
    collectionOfficerId: "",
    currentHolderId: "",
    storageLocation: ""
  });

  useEffect(() => {
    caseApi.listAssignableUsers().then(setUsers).catch(console.error);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const created = await evidenceApi.create(form);
    navigate(`/evidence/${created.evidenceId}`);
  }

  return (
    <section>
      <h1 className="mb-5 text-2xl font-semibold">Create Evidence</h1>
      <form onSubmit={onSubmit} className="grid gap-4 rounded border border-line bg-white p-5 lg:grid-cols-2">
        <Text label="Case ID" value={form.caseId} onChange={(caseId) => setForm({ ...form, caseId })} required />
        <Text label="Title" value={form.title} onChange={(title) => setForm({ ...form, title })} required />
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Evidence Type</span>
          <select className="w-full rounded border border-line px-3 py-2" value={form.evidenceType} onChange={(e) => setForm({ ...form, evidenceType: e.target.value as EvidenceType })}>
            {["PHYSICAL", "DIGITAL", "DOCUMENT", "AUDIO", "VIDEO", "IMAGE", "FORENSIC"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Status</span>
          <select className="w-full rounded border border-line px-3 py-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as EvidenceStatus })}>
            {["COLLECTED", "STORED", "SENT_TO_LAB", "UNDER_ANALYSIS", "SUBMITTED_TO_COURT", "CLOSED"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <OfficerSelect label="Collection Officer" users={users} value={form.collectionOfficerId} onChange={(collectionOfficerId) => setForm({ ...form, collectionOfficerId, currentHolderId: form.currentHolderId || collectionOfficerId })} />
        <OfficerSelect label="Current Holder" users={users} value={form.currentHolderId} onChange={(currentHolderId) => setForm({ ...form, currentHolderId })} />
        <Text label="Storage Location" value={form.storageLocation} onChange={(storageLocation) => setForm({ ...form, storageLocation })} />
        <label className="block lg:col-span-2">
          <span className="mb-1 block text-sm font-medium">Description</span>
          <textarea className="min-h-24 w-full rounded border border-line px-3 py-2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <div className="lg:col-span-2">
          <button className="inline-flex items-center gap-2 rounded bg-brand px-4 py-2 font-medium text-white">
            <Save size={16} aria-hidden="true" />
            Create Evidence
          </button>
        </div>
      </form>
    </section>
  );
}

function Text({ label, value, onChange, required }: { label: string; value: string; onChange: (value: string) => void; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input className="w-full rounded border border-line px-3 py-2" value={value} required={required} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function OfficerSelect({ label, users, value, onChange }: { label: string; users: UserSummary[]; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <select className="w-full rounded border border-line px-3 py-2" required value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select officer</option>
        {users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}
      </select>
    </label>
  );
}

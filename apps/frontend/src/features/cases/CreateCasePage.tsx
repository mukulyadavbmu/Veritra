import { MapPin, Radar, Save, Search } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { caseApi, type CreateCasePayload } from "./case.api";
import type { CasePriority, CaseStatus, UserSummary } from "./case.types";

export function CreateCasePage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<Array<{ caseId: string; title: string; status: string; score: number; reasons: string[] }>>([]);
  const [similarCases, setSimilarCases] = useState<Array<{ caseId: string; title: string; status: string; priority: string; similarityScore: number }>>([]);
  const [form, setForm] = useState<CreateCasePayload>({
    title: "",
    description: "",
    crimeType: "",
    priority: "MEDIUM",
    status: "FIR_REGISTERED",
    location: { address: "", city: "", state: "" },
    complainantName: "",
    complainantPhone: "",
    complainantAddress: "",
    assignedOfficerIds: []
  });

  useEffect(() => {
    caseApi.listAssignableUsers().then(setUsers).catch(console.error);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      const created = await caseApi.createCase(form);
      navigate(`/cases/${created.caseId}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create case.");
    }
  }

  async function runIntakeChecks() {
    setError(null);
    try {
      const [duplicateRows, similarRows] = await Promise.all([
        caseApi.detectDuplicates({
          title: form.title,
          description: form.description,
          complainantPhone: form.complainantPhone,
          complainantAddress: form.complainantAddress
        }),
        caseApi.suggestSimilarCases({
          title: form.title,
          description: form.description,
          crimeType: form.crimeType,
          location: { city: form.location.city, state: form.location.state }
        })
      ]);
      setDuplicates(duplicateRows);
      setSimilarCases(similarRows);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to run intake checks.");
    }
  }

  return (
    <section>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">Create Case</h1>
        <p className="mt-1 text-sm text-neutral-600">Complaint/FIR intake with duplicate detection, similarity suggestions, and map coordinates.</p>
      </div>

      <form onSubmit={onSubmit} className="grid gap-5 rounded border border-line bg-white p-5 lg:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Complainant Name</span>
          <input className="w-full rounded border border-line px-3 py-2" value={form.complainantName} onChange={(e) => setForm({ ...form, complainantName: e.target.value })} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Complainant Phone</span>
          <input className="w-full rounded border border-line px-3 py-2" value={form.complainantPhone} onChange={(e) => setForm({ ...form, complainantPhone: e.target.value })} />
        </label>
        <label className="block lg:col-span-2">
          <span className="mb-1 block text-sm font-medium">Complainant Address</span>
          <input className="w-full rounded border border-line px-3 py-2" value={form.complainantAddress} onChange={(e) => setForm({ ...form, complainantAddress: e.target.value })} />
        </label>
        <label className="block lg:col-span-2">
          <span className="mb-1 block text-sm font-medium">Title</span>
          <input className="w-full rounded border border-line px-3 py-2" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className="block lg:col-span-2">
          <span className="mb-1 block text-sm font-medium">Description</span>
          <textarea className="min-h-28 w-full rounded border border-line px-3 py-2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Crime Type</span>
          <input className="w-full rounded border border-line px-3 py-2" required value={form.crimeType} onChange={(e) => setForm({ ...form, crimeType: e.target.value })} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Priority</span>
          <select className="w-full rounded border border-line px-3 py-2" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as CasePriority })}>
            {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Initial Status</span>
          <select className="w-full rounded border border-line px-3 py-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as CaseStatus })}>
            {["FIR_REGISTERED", "OPEN", "UNDER_INVESTIGATION", "ON_HOLD"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Address</span>
          <input className="w-full rounded border border-line px-3 py-2" required value={form.location.address} onChange={(e) => setForm({ ...form, location: { ...form.location, address: e.target.value } })} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">City</span>
          <input className="w-full rounded border border-line px-3 py-2" required value={form.location.city} onChange={(e) => setForm({ ...form, location: { ...form.location, city: e.target.value } })} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">State</span>
          <input className="w-full rounded border border-line px-3 py-2" required value={form.location.state} onChange={(e) => setForm({ ...form, location: { ...form.location, state: e.target.value } })} />
        </label>
        <div className="lg:col-span-2 rounded border border-line bg-neutral-50 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium">
            <MapPin size={16} aria-hidden="true" />
            Map Location Tagging
          </div>
          <div
            role="button"
            tabIndex={0}
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const x = (event.clientX - rect.left) / rect.width;
              const y = (event.clientY - rect.top) / rect.height;
              setForm({
                ...form,
                location: {
                  ...form.location,
                  latitude: Number((28.7 - y * 1.2).toFixed(6)),
                  longitude: Number((76.8 + x * 1.6).toFixed(6))
                }
              });
            }}
            className="relative h-52 cursor-crosshair rounded border border-line bg-white"
          >
            <div className="absolute inset-0 bg-[linear-gradient(#e5e7eb_1px,transparent_1px),linear-gradient(90deg,#e5e7eb_1px,transparent_1px)] bg-[size:24px_24px]" />
            {form.location.latitude && form.location.longitude ? (
              <div className="absolute left-1/2 top-1/2 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand text-white shadow">
                <MapPin size={15} aria-hidden="true" />
              </div>
            ) : null}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input className="rounded border border-line px-3 py-2" placeholder="Latitude" type="number" step="0.000001" value={form.location.latitude ?? ""} onChange={(e) => setForm({ ...form, location: { ...form.location, latitude: e.target.value ? Number(e.target.value) : undefined } })} />
            <input className="rounded border border-line px-3 py-2" placeholder="Longitude" type="number" step="0.000001" value={form.location.longitude ?? ""} onChange={(e) => setForm({ ...form, location: { ...form.location, longitude: e.target.value ? Number(e.target.value) : undefined } })} />
          </div>
        </div>
        <label className="block lg:col-span-2">
          <span className="mb-1 block text-sm font-medium">Officer Assignment</span>
          <select
            multiple
            className="min-h-32 w-full rounded border border-line px-3 py-2"
            value={form.assignedOfficerIds}
            onChange={(event) =>
              setForm({ ...form, assignedOfficerIds: Array.from(event.target.selectedOptions).map((option) => option.value) })
            }
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.fullName} - {user.role?.name}</option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2 lg:col-span-2">
          <button className="inline-flex items-center gap-2 rounded border border-line px-4 py-2 font-medium" type="button" onClick={runIntakeChecks}>
            <Search size={16} aria-hidden="true" />
            Check Intake
          </button>
          <button className="inline-flex items-center gap-2 rounded bg-brand px-4 py-2 font-medium text-white" type="submit">
            <Save size={16} aria-hidden="true" />
            Create Case
          </button>
        </div>
        {error ? <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700 lg:col-span-2">{error}</p> : null}
        <IntakeResults duplicates={duplicates} similarCases={similarCases} />
      </form>
    </section>
  );
}

function IntakeResults({
  duplicates,
  similarCases
}: {
  duplicates: Array<{ caseId: string; title: string; status: string; score: number; reasons: string[] }>;
  similarCases: Array<{ caseId: string; title: string; status: string; priority: string; similarityScore: number }>;
}) {
  if (!duplicates.length && !similarCases.length) return null;
  return (
    <div className="grid gap-4 lg:col-span-2 xl:grid-cols-2">
      <div className="rounded border border-line bg-neutral-50 p-4">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Radar size={16} aria-hidden="true" /> Duplicate Candidates</h2>
        {duplicates.map((item) => (
          <div key={item.caseId} className="border-t border-line py-3 first:border-t-0">
            <p className="font-medium">{item.caseId} - {item.title}</p>
            <p className="text-sm text-neutral-600">{item.status} | Score {item.score}</p>
            <p className="text-xs text-neutral-500">{item.reasons.join(", ")}</p>
          </div>
        ))}
        {!duplicates.length ? <p className="text-sm text-neutral-600">No duplicate candidates found.</p> : null}
      </div>
      <div className="rounded border border-line bg-neutral-50 p-4">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Radar size={16} aria-hidden="true" /> Similar Previous Cases</h2>
        {similarCases.map((item) => (
          <div key={item.caseId} className="border-t border-line py-3 first:border-t-0">
            <p className="font-medium">{item.caseId} - {item.title}</p>
            <p className="text-sm text-neutral-600">{item.status} | {item.priority} | Score {item.similarityScore}</p>
          </div>
        ))}
        {!similarCases.length ? <p className="text-sm text-neutral-600">No similar indexed cases found.</p> : null}
      </div>
    </div>
  );
}

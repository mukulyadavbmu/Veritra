import { CheckCircle2, MapPin, Upload } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { missingPersonApi, type MissingPerson } from "./missing-person.api";

export function MissingPersonDetailPage() {
  const { id = "" } = useParams();
  const [person, setPerson] = useState<MissingPerson | null>(null);
  const [lead, setLead] = useState({ submittedBy: "", source: "", description: "", confidence: "50" });
  const [sighting, setSighting] = useState({ latitude: "", longitude: "", locationDescription: "", sightedAt: "", reportedBy: "", notes: "" });

  async function refresh() {
    setPerson(await missingPersonApi.get(id));
  }

  useEffect(() => { refresh().catch(console.error); }, [id]);

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await missingPersonApi.addLead(id, { ...lead, confidence: Number(lead.confidence) });
    setLead({ submittedBy: "", source: "", description: "", confidence: "50" });
    await refresh();
  }

  async function submitSighting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await missingPersonApi.addSighting(id, {
      latitude: Number(sighting.latitude),
      longitude: Number(sighting.longitude),
      locationDescription: sighting.locationDescription,
      sightedAt: new Date(sighting.sightedAt).toISOString(),
      reportedBy: sighting.reportedBy,
      notes: sighting.notes || undefined
    });
    setSighting({ latitude: "", longitude: "", locationDescription: "", sightedAt: "", reportedBy: "", notes: "" });
    await refresh();
  }

  if (!person) return <p className="text-sm text-neutral-600">Loading missing person...</p>;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-sm font-medium text-brand">{person.case?.caseId}</p>
          <h1 className="text-2xl font-semibold">{person.fullName}</h1>
          <p className="mt-1 text-sm text-neutral-600">{person.status} | Last seen {new Date(person.lastSeenAt).toLocaleString()}</p>
        </div>
        {person.status === "MISSING" ? (
          <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white" onClick={async () => { await missingPersonApi.update(id, { status: "LOCATED" }); await refresh(); }}>
            <CheckCircle2 size={16} aria-hidden="true" />
            Mark Located
          </button>
        ) : null}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Info title="Profile" lines={[`Age: ${person.age ?? "Unknown"}`, `Gender: ${person.gender ?? "Unknown"}`, person.physicalDescription || "No physical description.", person.clothingDescription || "No clothing description."]} />
        <Info title="Last Known Location" lines={[person.lastKnownLocation.address ?? "", [person.lastKnownLocation.city, person.lastKnownLocation.state].filter(Boolean).join(", ") || "Unknown"].filter(Boolean)} />
        <Info title="Case Links" lines={[`${person.leads.length} leads`, `${person.sightings.length} sightings`]} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <form onSubmit={submitLead} className="rounded border border-line bg-white p-4">
          <h2 className="mb-4 font-semibold">Record Lead</h2>
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Submitted by" value={lead.submittedBy} onChange={(e) => setLead({ ...lead, submittedBy: e.target.value })} required />
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Source" value={lead.source} onChange={(e) => setLead({ ...lead, source: e.target.value })} required />
          <textarea className="mb-3 min-h-24 w-full rounded border border-line px-3 py-2" placeholder="Description" value={lead.description} onChange={(e) => setLead({ ...lead, description: e.target.value })} required />
          <input className="mb-3 w-full rounded border border-line px-3 py-2" type="number" min={0} max={100} value={lead.confidence} onChange={(e) => setLead({ ...lead, confidence: e.target.value })} />
          <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Add Lead</button>
        </form>

        <form onSubmit={submitSighting} className="rounded border border-line bg-white p-4">
          <h2 className="mb-4 font-semibold">Record Sighting</h2>
          <div className="mb-3 grid gap-3 sm:grid-cols-2">
            <input className="rounded border border-line px-3 py-2" placeholder="Latitude" value={sighting.latitude} onChange={(e) => setSighting({ ...sighting, latitude: e.target.value })} required />
            <input className="rounded border border-line px-3 py-2" placeholder="Longitude" value={sighting.longitude} onChange={(e) => setSighting({ ...sighting, longitude: e.target.value })} required />
          </div>
          <input className="mb-3 w-full rounded border border-line px-3 py-2" type="datetime-local" value={sighting.sightedAt} onChange={(e) => setSighting({ ...sighting, sightedAt: e.target.value })} required />
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Location description" value={sighting.locationDescription} onChange={(e) => setSighting({ ...sighting, locationDescription: e.target.value })} required />
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Reported by" value={sighting.reportedBy} onChange={(e) => setSighting({ ...sighting, reportedBy: e.target.value })} required />
          <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Add Sighting</button>
        </form>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <LeadManagement person={person} onSaved={refresh} />
        <SightingMapView person={person} />
      </div>
    </section>
  );
}

function Info({ title, lines }: { title: string; lines: string[] }) {
  return <div className="rounded border border-line bg-white p-4"><h2 className="mb-3 font-semibold">{title}</h2>{lines.map((line) => <p key={line} className="text-sm text-neutral-700">{line}</p>)}</div>;
}

function LeadManagement({ person, onSaved }: { person: MissingPerson; onSaved: () => Promise<void> }) {
  return (
    <div className="rounded border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="font-semibold">Lead Management</h2>
        <Link className="text-sm text-brand" to={`/missing-persons/${person.id}/leads`}>Open</Link>
      </div>
      {person.leads.map((lead) => (
        <div key={lead.id} className="border-b border-line px-4 py-3 last:border-b-0">
          <p className="font-medium">{lead.source}</p>
          <p className="text-sm text-neutral-600">{lead.description}</p>
          <p className="mb-2 text-xs text-neutral-500">{lead.status} | Confidence {lead.confidence}</p>
          <div className="flex flex-wrap gap-2">
            <select className="rounded border border-line px-2 py-1 text-sm" value={lead.status} onChange={async (e) => { await missingPersonApi.updateLead(person.id, lead.id, { status: e.target.value as never }); await onSaved(); }}>
              {["NEW", "UNDER_REVIEW", "VERIFIED", "REJECTED"].map((status) => <option key={status}>{status}</option>)}
            </select>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-line px-2 py-1 text-sm">
              <Upload size={14} aria-hidden="true" />
              Attach
              <input type="file" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (file) { await missingPersonApi.attachLeadEvidence(person.id, lead.id, file); await onSaved(); } }} />
            </label>
          </div>
        </div>
      ))}
      {person.leads.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No leads yet.</p> : null}
    </div>
  );
}

function SightingMapView({ person }: { person: MissingPerson }) {
  return (
    <div className="rounded border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="font-semibold">Sighting Map View</h2>
        <MapPin size={18} className="text-brand" aria-hidden="true" />
      </div>
      {person.sightings.map((sighting) => (
        <div key={sighting.id} className="border-b border-line px-4 py-3 last:border-b-0">
          <p className="font-medium">{sighting.locationDescription}</p>
          <p className="text-sm text-neutral-600">{sighting.latitude}, {sighting.longitude}</p>
          <p className="text-xs text-neutral-500">{new Date(sighting.sightedAt).toLocaleString()} | {sighting.reportedBy}</p>
        </div>
      ))}
      {person.sightings.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No sightings recorded.</p> : null}
    </div>
  );
}

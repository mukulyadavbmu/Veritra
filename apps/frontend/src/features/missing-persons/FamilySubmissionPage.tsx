import { FormEvent, useEffect, useState } from "react";
import { missingPersonApi, type MissingPerson } from "./missing-person.api";

export function FamilySubmissionPage() {
  const [people, setPeople] = useState<MissingPerson[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [lead, setLead] = useState({ source: "Family Portal", description: "", confidence: "50" });
  const [sighting, setSighting] = useState({ latitude: "", longitude: "", locationDescription: "", sightedAt: "", notes: "" });

  useEffect(() => {
    missingPersonApi.portalList().then((items) => {
      setPeople(items);
      setSelectedId(items[0]?.id ?? "");
    }).catch(console.error);
  }, []);

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await missingPersonApi.portalLead(selectedId, { ...lead, confidence: Number(lead.confidence) });
    setLead({ source: "Family Portal", description: "", confidence: "50" });
  }

  async function submitSighting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await missingPersonApi.portalSighting(selectedId, {
      latitude: Number(sighting.latitude),
      longitude: Number(sighting.longitude),
      locationDescription: sighting.locationDescription,
      sightedAt: new Date(sighting.sightedAt).toISOString(),
      notes: sighting.notes || undefined
    });
    setSighting({ latitude: "", longitude: "", locationDescription: "", sightedAt: "", notes: "" });
  }

  return (
    <section className="space-y-4">
      <div className="rounded border border-line bg-white p-4">
        <h1 className="text-xl font-semibold">Missing Person Updates</h1>
        <select className="mt-3 w-full rounded border border-line px-3 py-2" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
          {people.map((person) => <option key={person.id} value={person.id}>{person.fullName} - {person.status}</option>)}
        </select>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={submitLead} className="rounded border border-line bg-white p-4">
          <h2 className="mb-3 font-semibold">Submit Lead</h2>
          <input className="mb-3 w-full rounded border border-line px-3 py-2" value={lead.source} onChange={(e) => setLead({ ...lead, source: e.target.value })} />
          <textarea className="mb-3 min-h-28 w-full rounded border border-line px-3 py-2" placeholder="What information do you have?" value={lead.description} onChange={(e) => setLead({ ...lead, description: e.target.value })} required />
          <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Submit Lead</button>
        </form>
        <form onSubmit={submitSighting} className="rounded border border-line bg-white p-4">
          <h2 className="mb-3 font-semibold">Submit Sighting</h2>
          <div className="mb-3 grid gap-3 sm:grid-cols-2">
            <input className="rounded border border-line px-3 py-2" placeholder="Latitude" value={sighting.latitude} onChange={(e) => setSighting({ ...sighting, latitude: e.target.value })} required />
            <input className="rounded border border-line px-3 py-2" placeholder="Longitude" value={sighting.longitude} onChange={(e) => setSighting({ ...sighting, longitude: e.target.value })} required />
          </div>
          <input className="mb-3 w-full rounded border border-line px-3 py-2" type="datetime-local" value={sighting.sightedAt} onChange={(e) => setSighting({ ...sighting, sightedAt: e.target.value })} required />
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Location description" value={sighting.locationDescription} onChange={(e) => setSighting({ ...sighting, locationDescription: e.target.value })} required />
          <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Submit Sighting</button>
        </form>
      </div>
    </section>
  );
}

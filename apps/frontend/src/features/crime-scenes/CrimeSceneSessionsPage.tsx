import { Plus } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { crimeSceneApi } from "./crime-scene.api";
import type { ChecklistCrimeType, CrimeSceneSession } from "./crime-scene.types";

export function CrimeSceneSessionsPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<CrimeSceneSession[]>([]);
  const [caseId, setCaseId] = useState("");
  const [crimeType, setCrimeType] = useState<ChecklistCrimeType>("Murder");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    crimeSceneApi.list().then(setSessions).catch(console.error);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const session = await crimeSceneApi.start({ caseId, crimeType, notes });
    navigate(`/crime-scenes/${session.id}`);
  }

  return (
    <section>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">Crime Scene Operations</h1>
        <p className="mt-1 text-sm text-neutral-600">Mobile-oriented scene sessions, checklists, media, and offline sync contracts.</p>
      </div>

      <form onSubmit={onSubmit} className="mb-5 grid gap-3 rounded border border-line bg-white p-4 lg:grid-cols-[1fr_220px_1fr_auto]">
        <input className="rounded border border-line px-3 py-2" placeholder="CASE-YYYY-NNNNNN" required value={caseId} onChange={(e) => setCaseId(e.target.value)} />
        <select className="rounded border border-line px-3 py-2" value={crimeType} onChange={(e) => setCrimeType(e.target.value as ChecklistCrimeType)}>
          {["Murder", "Theft", "Assault", "Missing Person", "Fraud"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <input className="rounded border border-line px-3 py-2" placeholder="Initial notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="inline-flex items-center justify-center gap-2 rounded bg-brand px-4 py-2 font-medium text-white">
          <Plus size={16} aria-hidden="true" />
          Start
        </button>
      </form>

      <div className="overflow-hidden rounded border border-line bg-white">
        {sessions.map((session) => (
          <Link key={session.id} to={`/crime-scenes/${session.id}`} className="grid gap-2 border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50 md:grid-cols-[1fr_180px_140px]">
            <div>
              <p className="font-medium">{session.case?.caseId} - {session.case?.title}</p>
              <p className="text-sm text-neutral-600">{session.crimeType}</p>
            </div>
            <p className="text-sm">{session.officer?.fullName}</p>
            <p className="text-sm">{session.status}</p>
          </Link>
        ))}
        {sessions.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No crime scene sessions.</p> : null}
      </div>
    </section>
  );
}

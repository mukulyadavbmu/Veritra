import { CheckCircle2, FilePlus, Mic, Upload } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { crimeSceneApi } from "./crime-scene.api";
import type { CrimeSceneSession } from "./crime-scene.types";

const tabs = ["Checklist", "Photos", "Voice Notes", "Summary"] as const;
type Tab = (typeof tabs)[number];

export function CrimeSceneSessionDetailPage() {
  const { id = "" } = useParams();
  const [session, setSession] = useState<CrimeSceneSession | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("Checklist");
  const [notes, setNotes] = useState("");

  async function refresh() {
    const data = await crimeSceneApi.get(id);
    setSession(data);
    setNotes(data.notes ?? "");
  }

  useEffect(() => {
    refresh().catch(console.error);
  }, [id]);

  if (!session) return <p className="text-sm text-neutral-600">Loading crime scene session...</p>;

  return (
    <section>
      <div className="mb-5 border-b border-line pb-4">
        <p className="mb-2 inline-flex rounded bg-white px-2 py-1 text-xs font-medium text-brand ring-1 ring-line">
          {session.case.caseId}
        </p>
        <h1 className="text-2xl font-semibold">{session.crimeType} Scene Session</h1>
        <p className="mt-1 text-sm text-neutral-600">{session.status} | Officer: {session.officer.fullName}</p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`rounded border px-3 py-2 text-sm ${activeTab === tab ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Checklist" ? <Checklist session={session} onSaved={refresh} /> : null}
      {activeTab === "Photos" ? <Photos session={session} onSaved={refresh} /> : null}
      {activeTab === "Voice Notes" ? <VoiceNotes session={session} onSaved={refresh} /> : null}
      {activeTab === "Summary" ? (
        <Summary session={session} notes={notes} setNotes={setNotes} onSaved={refresh} />
      ) : null}
    </section>
  );
}

function Checklist({ session, onSaved }: { session: CrimeSceneSession; onSaved: () => Promise<void> }) {
  return (
    <div className="rounded border border-line bg-white">
      {session.checklistItems.map((item) => (
        <label key={item.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
          <input
            type="checkbox"
            checked={item.isCompleted}
            onChange={async (event) => {
              await crimeSceneApi.updateChecklistItem(session.id, item.id, event.target.checked);
              await onSaved();
            }}
          />
          <span className={item.isCompleted ? "text-neutral-500 line-through" : ""}>{item.label}</span>
        </label>
      ))}
    </div>
  );
}

function Photos({ session, onSaved }: { session: CrimeSceneSession; onSaved: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    await crimeSceneApi.uploadPhoto(session.id, file, notes);
    setFile(null);
    setNotes("");
    await onSaved();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
        <h2 className="mb-3 font-semibold">Attach Photo</h2>
        <input className="mb-3 w-full text-sm" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <textarea className="mb-3 min-h-20 w-full rounded border border-line px-3 py-2" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <Upload size={16} aria-hidden="true" />
          Upload Photo
        </button>
      </form>
      <div className="rounded border border-line bg-white">
        {session.photos.map((photo) => (
          <div key={photo.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p className="font-medium">{photo.filename}</p>
            <p className="text-sm text-neutral-600">{photo.notes ?? "No notes"} | {new Date(photo.timestamp).toLocaleString()}</p>
            {photo.evidence ? (
              <Link className="text-sm font-medium text-brand" to={`/evidence/${photo.evidence.evidenceId}`}>{photo.evidence.evidenceId}</Link>
            ) : (
              <button className="mt-2 inline-flex items-center gap-2 rounded border border-line px-3 py-2 text-sm" onClick={async () => { await crimeSceneApi.convertPhoto(photo.id); await onSaved(); }}>
                <FilePlus size={16} aria-hidden="true" />
                Convert to Evidence
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function VoiceNotes({ session, onSaved }: { session: CrimeSceneSession; onSaved: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    await crimeSceneApi.uploadVoiceNote(session.id, file, duration ? Number(duration) : undefined, notes);
    setFile(null);
    setDuration("");
    setNotes("");
    await onSaved();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
        <h2 className="mb-3 font-semibold">Attach Voice Note</h2>
        <input className="mb-3 w-full text-sm" type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Duration seconds" value={duration} onChange={(e) => setDuration(e.target.value)} />
        <textarea className="mb-3 min-h-20 w-full rounded border border-line px-3 py-2" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <Mic size={16} aria-hidden="true" />
          Upload Voice Note
        </button>
      </form>
      <div className="rounded border border-line bg-white">
        {session.voiceNotes.map((voiceNote) => (
          <div key={voiceNote.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p className="font-medium">{voiceNote.filename}</p>
            <p className="text-sm text-neutral-600">{voiceNote.duration ?? 0}s | {new Date(voiceNote.timestamp).toLocaleString()}</p>
            {voiceNote.evidence ? (
              <Link className="text-sm font-medium text-brand" to={`/evidence/${voiceNote.evidence.evidenceId}`}>{voiceNote.evidence.evidenceId}</Link>
            ) : (
              <button className="mt-2 inline-flex items-center gap-2 rounded border border-line px-3 py-2 text-sm" onClick={async () => { await crimeSceneApi.convertVoiceNote(voiceNote.id); await onSaved(); }}>
                <FilePlus size={16} aria-hidden="true" />
                Convert to Evidence
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Summary({
  session,
  notes,
  setNotes,
  onSaved
}: {
  session: CrimeSceneSession;
  notes: string;
  setNotes: (value: string) => void;
  onSaved: () => Promise<void>;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div className="rounded border border-line bg-white p-4">
        <h2 className="mb-3 font-semibold">Session Notes</h2>
        <textarea className="mb-3 min-h-40 w-full rounded border border-line px-3 py-2" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white" onClick={async () => { await crimeSceneApi.updateNotes(session.id, { notes }); await onSaved(); }}>
            Save Notes
          </button>
          <button className="rounded border border-line px-3 py-2 text-sm" onClick={async () => { await crimeSceneApi.convertObservation(session.id); await onSaved(); }}>
            Convert Observations
          </button>
        </div>
      </div>
      <div className="rounded border border-line bg-white p-4">
        <h2 className="mb-3 font-semibold">Session Summary</h2>
        <p className="text-sm">Checklist: {session.checklistItems.filter((item) => item.isCompleted).length}/{session.checklistItems.length}</p>
        <p className="text-sm">Photos: {session.photos.length}</p>
        <p className="text-sm">Voice notes: {session.voiceNotes.length}</p>
        <button className="mt-4 inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white" onClick={async () => { await crimeSceneApi.complete(session.id); await onSaved(); }}>
          <CheckCircle2 size={16} aria-hidden="true" />
          Complete Session
        </button>
      </div>
    </div>
  );
}

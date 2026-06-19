import { CheckCircle2, Plus } from "lucide-react";
import { FormEvent, Suspense, lazy, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { caseApi } from "./case.api";
import type { CasePriority, CaseRecord, UserSummary } from "./case.types";

const CaseSimilarityView = lazy(() =>
  import("../intelligence/CaseSimilarityView").then((m) => ({ default: m.CaseSimilarityView }))
);
const EntityLinksView = lazy(() =>
  import("../intelligence/EntityLinksView").then((m) => ({ default: m.EntityLinksView }))
);
const GraphView = lazy(() =>
  import("../intelligence/GraphView").then((m) => ({ default: m.GraphView }))
);

const tabs = ["Overview", "FIR", "Timeline", "Attachments", "Suspects", "Witnesses", "Victims", "Notes", "Tasks", "Evidence", "Verification", "Reports", "Analytics", "Missing Person", "Intelligence", "Public Intelligence"] as const;
type Tab = (typeof tabs)[number];

export function CaseWorkspaceShell() {
  const { caseId = "" } = useParams();
  const [activeTab, setActiveTab] = useState<Tab>("Overview");
  const [workspace, setWorkspace] = useState<CaseRecord | null>(null);
  const [users, setUsers] = useState<UserSummary[]>([]);

  async function refresh() {
    const [caseData, assignableUsers] = await Promise.all([
      caseApi.getWorkspace(caseId),
      caseApi.listAssignableUsers()
    ]);
    setWorkspace(caseData);
    setUsers(assignableUsers);
  }

  useEffect(() => {
    refresh().catch(console.error);
  }, [caseId]);

  if (!workspace) {
    return <p className="text-sm text-neutral-600">Loading case workspace...</p>;
  }

  return (
    <section>
      <div className="mb-5 border-b border-line pb-4">
        <p className="mb-2 inline-flex rounded bg-white px-2 py-1 text-xs font-medium text-brand ring-1 ring-line">
          {workspace.caseId}
        </p>
        <h1 className="text-2xl font-semibold">{workspace.title}</h1>
        <p className="mt-1 text-sm text-neutral-600">{workspace.crimeType} | {workspace.priority} | {workspace.status}</p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded border px-3 py-2 text-sm ${activeTab === tab ? "border-brand bg-brand text-white" : "border-line bg-white"}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Overview" ? <Overview workspace={workspace} /> : null}
      {activeTab === "FIR" ? <FirTab caseId={workspace.caseId} workspace={workspace} onSaved={refresh} /> : null}
      {activeTab === "Timeline" ? <Timeline workspace={workspace} onSaved={refresh} /> : null}
      {activeTab === "Attachments" ? <AttachmentsTab caseId={workspace.caseId} workspace={workspace} onSaved={refresh} /> : null}
      {activeTab === "Suspects" ? <PersonTab caseId={workspace.caseId} entity="suspects" rows={workspace.suspects} onSaved={refresh} /> : null}
      {activeTab === "Witnesses" ? <PersonTab caseId={workspace.caseId} entity="witnesses" rows={workspace.witnesses} onSaved={refresh} /> : null}
      {activeTab === "Victims" ? <PersonTab caseId={workspace.caseId} entity="victims" rows={workspace.victims} onSaved={refresh} /> : null}
      {activeTab === "Notes" ? <NotesTab caseId={workspace.caseId} workspace={workspace} onSaved={refresh} /> : null}
      {activeTab === "Tasks" ? <TasksTab caseId={workspace.caseId} workspace={workspace} users={users} onSaved={refresh} /> : null}
      {activeTab === "Evidence" ? <EvidenceTab workspace={workspace} /> : null}
      {activeTab === "Verification" ? <VerificationTab workspace={workspace} /> : null}
      {activeTab === "Reports" ? <ReportsTab workspace={workspace} /> : null}
      {activeTab === "Analytics" ? <AnalyticsTab workspace={workspace} /> : null}
      {activeTab === "Missing Person" ? <MissingPersonTab workspace={workspace} /> : null}
      {activeTab === "Intelligence" ? (
        <Suspense fallback={<div className="py-8 text-center text-sm text-neutral-500">Loading intelligence module…</div>}>
          <IntelligenceTab caseId={workspace.caseId} />
        </Suspense>
      ) : null}
      {activeTab === "Public Intelligence" ? <PublicIntelligenceTab workspace={workspace} /> : null}
    </section>
  );
}

function PublicIntelligenceTab({ workspace }: { workspace: CaseRecord }) {
  return (
    <div className="rounded border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Public-Source Intelligence</h2>
          <p className="mt-1 text-sm text-neutral-600">Record public references, review findings, resolve entities, and attach approved reports to this case.</p>
        </div>
        <Link className="rounded bg-brand px-3 py-2 text-sm font-medium text-white" to={`/intelligence/public?caseId=${workspace.caseId}`}>
          New Public Search
        </Link>
      </div>
    </div>
  );
}

function IntelligenceTab({ caseId }: { caseId: string }) {
  const subTabs = ["Similarity", "Entity Links", "Graph"] as const;
  type SubTab = (typeof subTabs)[number];
  const [active, setActive] = useState<SubTab>("Similarity");

  return (
    <div>
      {/* Sub-tab bar */}
      <div className="mb-5 flex gap-1.5 rounded-xl border border-line bg-neutral-50 p-1">
        {subTabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setActive(t)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
              active === t
                ? "bg-white text-brand shadow-sm ring-1 ring-line"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {active === "Similarity" && <CaseSimilarityView caseId={caseId} />}
      {active === "Entity Links" && <EntityLinksView caseId={caseId} />}
      {active === "Graph" && <GraphView caseId={caseId} />}
    </div>
  );
}

function Overview({ workspace }: { workspace: CaseRecord }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <InfoBlock title="Location" lines={[workspace.location.address, `${workspace.location.city}, ${workspace.location.state}`]} />
      <InfoBlock title="Assigned Officers" lines={workspace.assignments.map((item) => item.user.fullName)} />
      <InfoBlock title="Complainant" lines={[workspace.complainantName || "Not recorded", workspace.complainantPhone || "", workspace.complainantAddress || ""].filter(Boolean)} />
      <InfoBlock title="Description" lines={[workspace.description || "No description recorded."]} />
    </div>
  );
}

function InfoBlock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="rounded border border-line bg-white p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {lines.length ? lines.map((line) => <p key={line} className="text-sm text-neutral-700">{line}</p>) : <p className="text-sm text-neutral-600">None</p>}
    </div>
  );
}

function Timeline({ workspace, onSaved }: { workspace: CaseRecord; onSaved: () => Promise<void> }) {
  const [q, setQ] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const filtered = workspace.timelineEvents.filter((event) =>
    `${event.eventType} ${event.title} ${event.description ?? ""}`.toLowerCase().includes(q.toLowerCase())
  );

  async function addManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await caseApi.addTimelineEvent(workspace.caseId, { title, description });
    setTitle("");
    setDescription("");
    await onSaved();
  }

  async function exportTimeline(format: "JSON" | "PDF") {
    const token = window.localStorage.getItem("accessToken");
    const response = await fetch(caseApi.timelineExportUrl(workspace.caseId, format), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined
    });
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${workspace.caseId}-timeline.${format.toLowerCase()}`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <form onSubmit={addManual} className="rounded border border-line bg-white p-4">
        <h2 className="mb-4 font-semibold">Manual Timeline Entry</h2>
        <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Title" required value={title} onChange={(event) => setTitle(event.target.value)} />
        <textarea className="mb-3 min-h-24 w-full rounded border border-line px-3 py-2" placeholder="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
        <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <Plus size={16} aria-hidden="true" />
          Add Entry
        </button>
      </form>
      <div className="rounded border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <input className="rounded border border-line px-3 py-2 text-sm" placeholder="Search timeline" value={q} onChange={(event) => setQ(event.target.value)} />
          <div className="flex gap-2">
            <button type="button" onClick={() => exportTimeline("JSON")} className="rounded border border-line px-3 py-2 text-sm">Export JSON</button>
            <button type="button" onClick={() => exportTimeline("PDF")} className="rounded border border-line px-3 py-2 text-sm">Export PDF</button>
          </div>
        </div>
        {filtered.map((event) => (
          <div key={event.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p className="text-sm font-semibold">{event.eventType}</p>
            <p className="text-sm text-neutral-700">{event.title}</p>
            <p className="text-xs text-neutral-500">{new Date(event.occurredAt).toLocaleString()}</p>
          </div>
        ))}
        {!filtered.length ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No timeline events match.</p> : null}
      </div>
    </div>
  );
}

function FirTab({ caseId, workspace, onSaved }: { caseId: string; workspace: CaseRecord; onSaved: () => Promise<void> }) {
  const [firDate, setFirDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [station, setStation] = useState("");
  const [filedBy, setFiledBy] = useState("");
  const [file, setFile] = useState<File | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await caseApi.createFir(caseId, { firDate: new Date(firDate).toISOString(), station, filedBy, file: file ?? undefined });
    setStation("");
    setFiledBy("");
    setFile(null);
    await onSaved();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
        <h2 className="mb-4 font-semibold">Register FIR</h2>
        <input className="mb-3 w-full rounded border border-line px-3 py-2" type="datetime-local" required value={firDate} onChange={(event) => setFirDate(event.target.value)} />
        <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Station" required value={station} onChange={(event) => setStation(event.target.value)} />
        <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Filed by" required value={filedBy} onChange={(event) => setFiledBy(event.target.value)} />
        <input className="mb-3 w-full text-sm" type="file" accept="application/pdf,.doc,.docx,.txt,image/*" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Create FIR</button>
      </form>
      <div className="rounded border border-line bg-white">
        {workspace.firRecords.map((fir) => (
          <div key={fir.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p className="font-medium">{fir.firNumber}</p>
            <p className="text-sm text-neutral-600">{fir.station} | Filed by {fir.filedBy}</p>
            <p className="text-xs text-neutral-500">{new Date(fir.firDate).toLocaleString()}</p>
            {fir.documentFile ? <p className="mt-1 text-xs text-neutral-500">{fir.documentFile.originalFilename}</p> : null}
          </div>
        ))}
        {!workspace.firRecords.length ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No FIR records registered.</p> : null}
      </div>
    </div>
  );
}

function AttachmentsTab({ caseId, workspace, onSaved }: { caseId: string; workspace: CaseRecord; onSaved: () => Promise<void> }) {
  const [title, setTitle] = useState("");
  const [attachmentType, setAttachmentType] = useState<"PDF" | "IMAGE" | "DOCUMENT">("DOCUMENT");
  const [file, setFile] = useState<File | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    await caseApi.addAttachment(caseId, { title, attachmentType, file });
    setTitle("");
    setFile(null);
    await onSaved();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
        <h2 className="mb-4 font-semibold">Add Attachment</h2>
        <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Title" required value={title} onChange={(event) => setTitle(event.target.value)} />
        <select className="mb-3 w-full rounded border border-line px-3 py-2" value={attachmentType} onChange={(event) => setAttachmentType(event.target.value as typeof attachmentType)}>
          {["DOCUMENT", "PDF", "IMAGE"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <input className="mb-3 w-full text-sm" type="file" required accept="application/pdf,.doc,.docx,.txt,image/*" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        <button className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">Upload</button>
      </form>
      <div className="rounded border border-line bg-white">
        {workspace.attachments.map((attachment) => (
          <div key={attachment.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p className="font-medium">{attachment.title}</p>
            <p className="text-sm text-neutral-600">{attachment.attachmentType} | {attachment.documentFile.originalFilename}</p>
            <p className="text-xs text-neutral-500">{new Date(attachment.uploadedAt).toLocaleString()}</p>
          </div>
        ))}
        {!workspace.attachments.length ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No workspace attachments.</p> : null}
      </div>
    </div>
  );
}

function PersonTab({
  caseId,
  entity,
  rows,
  onSaved
}: {
  caseId: string;
  entity: "suspects" | "witnesses" | "victims";
  rows: CaseRecord["suspects"];
  onSaved: () => Promise<void>;
}) {
  const [fullName, setFullName] = useState("");
  const [detail, setDetail] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const detailKey = entity === "witnesses" ? "statement" : entity === "victims" ? "impactNote" : "description";
    await caseApi.addPerson(caseId, entity, { fullName, [detailKey]: detail });
    setFullName("");
    setDetail("");
    await onSaved();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
        <h2 className="mb-4 font-semibold">Add {entity.slice(0, -1)}</h2>
        <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Full name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <textarea className="mb-3 min-h-24 w-full rounded border border-line px-3 py-2" placeholder="Details" value={detail} onChange={(e) => setDetail(e.target.value)} />
        <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <Plus size={16} aria-hidden="true" />
          Add
        </button>
      </form>
      <div className="rounded border border-line bg-white">
        {rows.map((row) => (
          <div key={row.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p className="font-medium">{row.fullName}</p>
            <p className="text-sm text-neutral-600">{row.description || row.statement || row.impactNote || row.status}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function NotesTab({ caseId, workspace, onSaved }: { caseId: string; workspace: CaseRecord; onSaved: () => Promise<void> }) {
  const [body, setBody] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await caseApi.addNote(caseId, { body });
    setBody("");
    await onSaved();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
        <h2 className="mb-4 font-semibold">Add note</h2>
        <textarea className="mb-3 min-h-32 w-full rounded border border-line px-3 py-2" required value={body} onChange={(e) => setBody(e.target.value)} />
        <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <Plus size={16} aria-hidden="true" />
          Add Note
        </button>
      </form>
      <div className="rounded border border-line bg-white">
        {workspace.notes.map((note) => (
          <div key={note.id} className="border-b border-line px-4 py-3 last:border-b-0">
            <p className="text-sm text-neutral-700">{note.body}</p>
            <p className="mt-1 text-xs text-neutral-500">{note.author?.fullName} | {new Date(note.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TasksTab({
  caseId,
  workspace,
  users,
  onSaved
}: {
  caseId: string;
  workspace: CaseRecord;
  users: UserSummary[];
  onSaved: () => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [assignedToId, setAssignedToId] = useState("");
  const [priority, setPriority] = useState<CasePriority>("MEDIUM");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await caseApi.addTask(caseId, { title, priority, assignedToId: assignedToId || undefined });
    setTitle("");
    setAssignedToId("");
    await onSaved();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
        <h2 className="mb-4 font-semibold">Create task</h2>
        <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Task title" required value={title} onChange={(e) => setTitle(e.target.value)} />
        <select className="mb-3 w-full rounded border border-line px-3 py-2" value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)}>
          <option value="">Unassigned</option>
          {users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}
        </select>
        <select className="mb-3 w-full rounded border border-line px-3 py-2" value={priority} onChange={(e) => setPriority(e.target.value as CasePriority)}>
          {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((item) => <option key={item}>{item}</option>)}
        </select>
        <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <Plus size={16} aria-hidden="true" />
          Create Task
        </button>
      </form>
      <div className="rounded border border-line bg-white">
        {workspace.tasks.map((task) => (
          <div key={task.id} className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
            <div>
              <p className="font-medium">{task.title}</p>
              <p className="text-sm text-neutral-600">{task.priority} | {task.status} | {task.assignedTo?.fullName ?? "Unassigned"}</p>
            </div>
            {task.status !== "COMPLETED" ? (
              <button
                type="button"
                onClick={async () => {
                  await caseApi.completeTask(caseId, task.id);
                  await onSaved();
                }}
                className="inline-flex items-center gap-2 rounded border border-line px-3 py-2 text-sm"
              >
                <CheckCircle2 size={16} aria-hidden="true" />
                Complete
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function EvidenceTab({ workspace }: { workspace: CaseRecord }) {
  return (
    <div className="rounded border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="font-semibold">Evidence</h2>
        <Link className="rounded bg-brand px-3 py-2 text-sm font-medium text-white" to={`/evidence/new?caseId=${workspace.caseId}`}>
          Add Evidence
        </Link>
      </div>
      {workspace.evidence.map((item) => (
        <Link key={item.id} to={`/evidence/${item.evidenceId}`} className="block border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50">
          <p className="text-sm font-semibold text-brand">{item.evidenceId}</p>
          <p className="font-medium">{item.title}</p>
          <p className="text-sm text-neutral-600">{item.evidenceType} | {item.status} | Holder: {item.currentHolder?.fullName}</p>
        </Link>
      ))}
      {workspace.evidence.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No evidence recorded.</p> : null}
    </div>
  );
}

function VerificationTab({ workspace }: { workspace: CaseRecord }) {
  const hashes = workspace.evidence.flatMap((item) => item.hashes.map((hash) => ({ evidence: item, hash })));

  return (
    <div className="rounded border border-line bg-white">
      {hashes.map(({ evidence, hash }) => (
        <Link key={hash.id} to={`/evidence/${evidence.evidenceId}`} className="block border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50">
          <p className="text-sm font-semibold text-brand">{evidence.evidenceId}</p>
          <p className="font-medium">{evidence.title}</p>
          <p className="text-sm text-neutral-600">
            Integrity: {hash.integrityStatus} | Authenticity: {hash.authenticityStatus} | Duplicate: {String(hash.isDuplicate)}
          </p>
          <p className="break-all text-xs text-neutral-500">SHA256: {hash.hashValue}</p>
        </Link>
      ))}
      {hashes.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No verification records yet.</p> : null}
    </div>
  );
}

function ReportsTab({ workspace }: { workspace: CaseRecord }) {
  return (
    <div className="rounded border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 className="font-semibold">Reports</h2>
        <div className="flex gap-2">
          <Link className="rounded border border-line px-3 py-2 text-sm" to={`/reports/generate?caseId=${workspace.caseId}`}>
            Generate Report
          </Link>
          <Link className="rounded bg-brand px-3 py-2 text-sm font-medium text-white" to={`/reports/court-package?caseId=${workspace.caseId}`}>
            Court Package
          </Link>
        </div>
      </div>
      {workspace.reports.map((report) => (
        <Link key={report.id} to={`/reports/${report.id}`} className="block border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50">
          <p className="font-medium">{report.reportType}</p>
          <p className="text-sm text-neutral-600">Version {report.version} | {report.status}</p>
          <p className="text-xs text-neutral-500">{new Date(report.generatedAt).toLocaleString()}</p>
        </Link>
      ))}
      {workspace.reports.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No reports generated.</p> : null}
    </div>
  );
}

function AnalyticsTab({ workspace }: { workspace: CaseRecord }) {
  const completedTasks = workspace.tasks.filter((task) => task.status === "COMPLETED").length;
  const duplicateEvidence = workspace.evidence.reduce((sum, item) => sum + item.hashes.filter((hash) => hash.isDuplicate).length, 0);
  const verifiedEvidence = workspace.evidence.reduce((sum, item) => sum + item.hashes.filter((hash) => hash.integrityStatus === "VERIFIED").length, 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <InfoBlock title="Case Activity" lines={[`${workspace.timelineEvents.length} timeline events`, `${workspace.auditLogs.length} audit entries`]} />
        <InfoBlock title="People" lines={[`${workspace.suspects.length} suspects`, `${workspace.witnesses.length} witnesses`, `${workspace.victims.length} victims`]} />
        <InfoBlock title="Tasks" lines={[`${workspace.tasks.length} total`, `${completedTasks} completed`]} />
        <InfoBlock title="Evidence Verification" lines={[`${workspace.evidence.length} evidence records`, `${verifiedEvidence} verified hashes`, `${duplicateEvidence} duplicates`]} />
      </div>
      <div className="rounded border border-line bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Operational Analytics</h2>
            <p className="mt-1 text-sm text-neutral-600">Case-local counts are shown here. The main analytics dashboard aggregates metrics across cases, officers, investigations, and crime patterns.</p>
          </div>
          <Link className="rounded bg-brand px-3 py-2 text-sm font-medium text-white" to="/analytics">
            Open Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

function MissingPersonTab({ workspace }: { workspace: CaseRecord }) {
  return (
    <div className="rounded border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 className="font-semibold">Missing Persons</h2>
        <Link className="rounded bg-brand px-3 py-2 text-sm font-medium text-white" to={`/missing-persons?caseId=${workspace.caseId}`}>
          Register
        </Link>
      </div>
      {workspace.missingPersons.map((person) => (
        <Link key={person.id} to={`/missing-persons/${person.id}`} className="block border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50">
          <p className="font-medium">{person.fullName}</p>
          <p className="text-sm text-neutral-600">{person.status} | {person.leads.length} leads | {person.sightings.length} sightings</p>
          <p className="text-xs text-neutral-500">Last seen {new Date(person.lastSeenAt).toLocaleString()}</p>
        </Link>
      ))}
      {workspace.missingPersons.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No missing person records linked to this case.</p> : null}
    </div>
  );
}

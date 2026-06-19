import { CheckCircle2, Upload } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { caseApi } from "../cases/case.api";
import type { EvidenceRecord, UserSummary } from "../cases/case.types";
import { evidenceApi } from "./evidence.api";

export function EvidenceDetailPage() {
  const { evidenceId = "" } = useParams();
  const [evidence, setEvidence] = useState<EvidenceRecord | null>(null);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [verification, setVerification] = useState<null | {
    verified: boolean;
    duplicateFound: boolean;
    metadataAvailable: boolean;
    integrityStatus: string;
    authenticityStatus: string;
    hashValue: string;
  }>(null);

  async function refresh() {
    const [record, assignableUsers] = await Promise.all([
      evidenceApi.get(evidenceId),
      caseApi.listAssignableUsers()
    ]);
    setEvidence(record);
    setUsers(assignableUsers);
  }

  useEffect(() => {
    refresh().catch(console.error);
  }, [evidenceId]);

  if (!evidence) {
    return <p className="text-sm text-neutral-600">Loading evidence...</p>;
  }

  return (
    <section>
      <div className="mb-5 border-b border-line pb-4">
        <p className="mb-2 inline-flex rounded bg-white px-2 py-1 text-xs font-medium text-brand ring-1 ring-line">
          {evidence.evidenceId}
        </p>
        <h1 className="text-2xl font-semibold">{evidence.title}</h1>
        <p className="mt-1 text-sm text-neutral-600">{evidence.evidenceType} | {evidence.status} | Holder: {evidence.currentHolder?.fullName}</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Panel title="Evidence Codes">
            <div className="grid gap-4 sm:grid-cols-2">
              {evidence.qrCode ? (
                <div>
                  <p className="mb-2 text-sm font-medium">QR Code</p>
                  <img className="max-w-48 rounded border border-line bg-white p-2" src={evidence.qrCode} alt={`${evidence.evidenceId} QR code`} />
                </div>
              ) : null}
              {evidence.barcode ? (
                <div>
                  <p className="mb-2 text-sm font-medium">Barcode</p>
                  <img className="w-full rounded border border-line bg-white p-2" src={evidence.barcode} alt={`${evidence.evidenceId} barcode`} />
                </div>
              ) : null}
              {!evidence.qrCode && !evidence.barcode ? <p className="text-sm text-neutral-600">Codes are generated for newly created evidence records.</p> : null}
            </div>
          </Panel>
          <Panel title="Evidence Files">
            {evidence.files.map((file) => (
              <div key={file.id} className="border-b border-line py-3 last:border-b-0">
                <p className="font-medium">{file.originalFilename}</p>
                <p className="text-sm text-neutral-600">{file.mimeType} | {file.fileSize} bytes</p>
                {file.metadata ? (
                  <pre className="mt-2 overflow-auto rounded bg-neutral-50 p-2 text-xs text-neutral-600">{JSON.stringify(file.metadata, null, 2)}</pre>
                ) : null}
                <p className="break-all text-xs text-neutral-500">{file.hash?.hashValue}</p>
              </div>
            ))}
            {evidence.files.length === 0 ? <p className="text-sm text-neutral-600">No files uploaded.</p> : null}
          </Panel>

          <Panel title="Evidence Verification">
            {verification ? (
              <div className="grid gap-2 text-sm">
                <p>Verified: {String(verification.verified)}</p>
                <p>Duplicate Found: {String(verification.duplicateFound)}</p>
                <p>Metadata Available: {String(verification.metadataAvailable)}</p>
                <p>Integrity Status: {verification.integrityStatus}</p>
                <p>Authenticity Status: {verification.authenticityStatus}</p>
                <p className="break-all">SHA256: {verification.hashValue}</p>
              </div>
            ) : (
              <div className="grid gap-2 text-sm">
                {evidence.hashes.map((hash) => (
                  <div key={hash.id} className="rounded border border-line p-3">
                    <p>Integrity Status: {hash.integrityStatus}</p>
                    <p>Authenticity Status: {hash.authenticityStatus}</p>
                    <p>Duplicate Found: {String(hash.isDuplicate)}</p>
                    <p className="break-all">SHA256: {hash.hashValue}</p>
                  </div>
                ))}
                {evidence.hashes.length === 0 ? <p className="text-neutral-600">Upload a file to generate verification output.</p> : null}
              </div>
            )}
          </Panel>

          <Panel title="Chain of Custody">
            {evidence.transfers.map((transfer) => (
              <div key={transfer.id} className="border-b border-line py-3 last:border-b-0">
                <p className="text-sm font-medium">{transfer.fromOfficer.fullName} to {transfer.toOfficer.fullName}</p>
                <p className="text-sm text-neutral-600">{transfer.reason}</p>
                <p className="text-xs text-neutral-500">{new Date(transfer.timestamp).toLocaleString()}</p>
              </div>
            ))}
            {evidence.transfers.length === 0 ? <p className="text-sm text-neutral-600">No custody transfers recorded.</p> : null}
          </Panel>
        </div>

        <div className="space-y-4">
          <UploadForm evidenceId={evidence.evidenceId} onUploaded={async (result) => { setVerification(result); await refresh(); }} />
          <TransferForm evidenceId={evidence.evidenceId} users={users} onTransferred={refresh} />
        </div>
      </div>
    </section>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded border border-line bg-white p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </div>
  );
}

function UploadForm({
  evidenceId,
  onUploaded
}: {
  evidenceId: string;
  onUploaded: (verification: {
    verified: boolean;
    duplicateFound: boolean;
    metadataAvailable: boolean;
    integrityStatus: string;
    authenticityStatus: string;
    hashValue: string;
  }) => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) return;
    const result = await evidenceApi.upload(evidenceId, file);
    await onUploaded(result.verification);
    setFile(null);
  }

  return (
    <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
      <h2 className="mb-3 font-semibold">Upload Evidence File</h2>
      <input
        className="mb-3 w-full text-sm"
        type="file"
        accept="image/*,video/*,audio/*,application/pdf,.doc,.docx,.txt"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
        <Upload size={16} aria-hidden="true" />
        Upload
      </button>
    </form>
  );
}

function TransferForm({ evidenceId, users, onTransferred }: { evidenceId: string; users: UserSummary[]; onTransferred: () => Promise<void> }) {
  const [toOfficerId, setToOfficerId] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await evidenceApi.transfer(evidenceId, { toOfficerId, reason, notes });
    setToOfficerId("");
    setReason("");
    setNotes("");
    await onTransferred();
  }

  return (
    <form onSubmit={onSubmit} className="rounded border border-line bg-white p-4">
      <h2 className="mb-3 font-semibold">Transfer Custody</h2>
      <select className="mb-3 w-full rounded border border-line px-3 py-2" required value={toOfficerId} onChange={(e) => setToOfficerId(e.target.value)}>
        <option value="">To officer</option>
        {users.map((user) => <option key={user.id} value={user.id}>{user.fullName}</option>)}
      </select>
      <input className="mb-3 w-full rounded border border-line px-3 py-2" required placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
      <textarea className="mb-3 min-h-20 w-full rounded border border-line px-3 py-2" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
        <CheckCircle2 size={16} aria-hidden="true" />
        Record Transfer
      </button>
    </form>
  );
}

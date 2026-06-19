import { Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { EvidenceRecord } from "../cases/case.types";
import { evidenceApi } from "./evidence.api";

export function EvidenceListPage() {
  const [items, setItems] = useState<EvidenceRecord[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    evidenceApi.search().then(setItems).catch(console.error);
  }, []);

  const filtered = items.filter((item) =>
    `${item.evidenceId} ${item.title} ${item.evidenceType} ${item.status}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <section>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Evidence Vault</h1>
          <p className="mt-1 text-sm text-neutral-600">Search, filter, and inspect evidence records.</p>
        </div>
        <Link to="/evidence/new" className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <Plus size={16} aria-hidden="true" />
          New Evidence
        </Link>
      </div>

      <label className="mb-4 flex items-center gap-2 rounded border border-line bg-white px-3 py-2">
        <Search size={16} className="text-neutral-500" aria-hidden="true" />
        <input className="w-full outline-none" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search evidence" />
      </label>

      <div className="overflow-hidden rounded border border-line bg-white">
        {filtered.map((item) => (
          <Link key={item.id} to={`/evidence/${item.evidenceId}`} className="grid gap-2 border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50 md:grid-cols-[1fr_130px_160px]">
            <div>
              <p className="text-sm font-semibold text-brand">{item.evidenceId}</p>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-neutral-600">{item.evidenceType}</p>
            </div>
            <p className="text-sm">{item.status}</p>
            <p className="text-sm">{item.currentHolder?.fullName}</p>
          </Link>
        ))}
        {filtered.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No evidence found.</p> : null}
      </div>
    </section>
  );
}

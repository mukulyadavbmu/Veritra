import { Plus, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../../shared/ui/EmptyState";
import { LoadingState } from "../../shared/ui/LoadingState";
import { caseApi } from "./case.api";

export function CaseListPage() {
  const [query, setQuery] = useState("");
  const { data: cases = [], isLoading } = useQuery({
    queryKey: ["cases"],
    queryFn: caseApi.listCases
  });

  const filtered = cases.filter((item) =>
    `${item.caseId} ${item.title} ${item.crimeType}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <section>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Cases</h1>
          <p className="mt-1 text-sm text-neutral-600">Core case management records anchored by Case ID.</p>
        </div>
        <Link className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white" to="/cases/new">
          <Plus size={16} aria-hidden="true" />
          New Case
        </Link>
      </div>

      <label className="mb-4 flex items-center gap-2 rounded border border-line bg-white px-3 py-2">
        <Search size={16} className="text-neutral-500" aria-hidden="true" />
        <input
          className="w-full outline-none"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by Case ID, title, or crime type"
        />
      </label>

      {isLoading ? <LoadingState label="Loading cases" /> : null}

      {!isLoading && filtered.length === 0 ? <EmptyState title="No cases found" /> : null}

      {!isLoading && filtered.length > 0 ? (
        <div className="overflow-hidden rounded border border-line bg-white">
          {filtered.map((item) => (
          <Link
            key={item.id}
            to={`/cases/${item.caseId}`}
            className="grid gap-2 border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50 md:grid-cols-[1fr_140px_120px]"
          >
            <div>
              <p className="text-sm font-semibold text-brand">{item.caseId}</p>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-neutral-600">{item.crimeType}</p>
            </div>
            <p className="text-sm">{item.priority}</p>
            <p className="text-sm">{item.status}</p>
          </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}

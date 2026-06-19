import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { LoadingState } from "../../shared/ui/LoadingState";
import { intelligenceApi } from "./intelligence.api";

export function PublicSearchResultsPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: search, isLoading, refetch } = useQuery({
    queryKey: ["public-intelligence-search", id],
    queryFn: () => intelligenceApi.getPublicSearch(id),
    enabled: Boolean(id)
  });

  if (isLoading || !search) return <LoadingState label="Loading public intelligence results" />;
  const currentSearch = search;

  async function review(resultId: string, reviewStatus: "APPROVED" | "REJECTED") {
    await intelligenceApi.reviewPublicResult(resultId, { reviewStatus });
    await refetch();
  }

  async function generateReport() {
    const report = await intelligenceApi.generatePublicReport(currentSearch.id);
    navigate(`/intelligence/public/reports/${report.id}`);
  }

  const approvedCount = currentSearch.results.filter((result) => result.reviewStatus === "APPROVED").length;

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Search Results</h1>
          <p className="mt-1 text-sm text-neutral-600">{[currentSearch.name, currentSearch.email, currentSearch.username, currentSearch.phoneNumber].filter(Boolean).join(" | ")}</p>
        </div>
        <div className="flex gap-2">
          <Link className="rounded border border-line px-3 py-2 text-sm" to={`/intelligence/public/${currentSearch.id}/resolution`}>
            Entity Resolution
          </Link>
          <button disabled={!approvedCount} onClick={generateReport} className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
            <FileText size={16} aria-hidden="true" />
            Generate Report
          </button>
        </div>
      </div>

      <div className="grid gap-3">
        {currentSearch.results.map((result) => (
          <article key={result.id} className="rounded border border-line bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-brand">{result.sourceType}</p>
                <h2 className="font-semibold">{result.title || result.sourceName}</h2>
                <a className="break-all text-sm text-neutral-600 underline" href={result.sourceUrl} target="_blank" rel="noreferrer">{result.sourceUrl}</a>
              </div>
              <span className="rounded bg-neutral-100 px-2 py-1 text-xs font-medium">{result.reviewStatus}</span>
            </div>
            <p className="mt-3 text-sm text-neutral-700">{result.summary || "No summary recorded."}</p>
            <div className="mt-3 grid gap-2 text-sm md:grid-cols-3">
              <p>Source confidence: {Math.round(result.confidenceScore * 100)}%</p>
              <p>Match confidence: {Math.round(result.matchConfidence * 100)}%</p>
              <p>Reasons: {result.matchReasons.join(", ") || "None"}</p>
            </div>
            <div className="mt-4 flex gap-2">
              <button onClick={() => review(result.id, "APPROVED")} className="rounded bg-emerald-600 px-3 py-2 text-sm font-medium text-white">
                Approve
              </button>
              <button onClick={() => review(result.id, "REJECTED")} className="rounded border border-line px-3 py-2 text-sm">
                Reject
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { LoadingState } from "../../shared/ui/LoadingState";
import { intelligenceApi } from "./intelligence.api";

export function PublicEntityResolutionPage() {
  const { id = "" } = useParams();
  const { data: search, isLoading } = useQuery({
    queryKey: ["public-intelligence-search", id],
    queryFn: () => intelligenceApi.getPublicSearch(id),
    enabled: Boolean(id)
  });

  if (isLoading || !search) return <LoadingState label="Loading entity resolution" />;

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Entity Resolution</h1>
          <p className="mt-1 text-sm text-neutral-600">Review match reasons and conflicting signals before approving findings.</p>
        </div>
        <Link className="rounded border border-line px-3 py-2 text-sm" to={`/intelligence/public/${search.id}`}>
          Back to Results
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <aside className="rounded border border-line bg-white p-4">
          <h2 className="mb-3 font-semibold">Search Inputs</h2>
          {[
            ["Name", search.name],
            ["Alias", search.alias],
            ["Email", search.email],
            ["Username", search.username],
            ["Phone", search.phoneNumber],
            ["Vehicle", search.vehicleNumber],
            ["Location", search.location]
          ].map(([label, value]) => (
            <p key={label} className="mb-2 text-sm"><span className="font-medium">{label}:</span> {value || "None"}</p>
          ))}
        </aside>
        <div className="grid gap-3">
          {search.results.map((result) => (
            <article key={result.id} className="rounded border border-line bg-white p-4">
              <div className="flex flex-wrap justify-between gap-3">
                <h2 className="font-semibold">{result.sourceName}</h2>
                <span className="text-sm font-medium">{Math.round(result.matchConfidence * 100)}% match</span>
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium">Match Reasons</p>
                  {result.matchReasons.length ? result.matchReasons.map((reason) => <p key={reason} className="text-sm text-neutral-700">{reason}</p>) : <p className="text-sm text-neutral-500">No direct matches.</p>}
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium">Conflicting Signals</p>
                  {result.conflictingSignals.length ? result.conflictingSignals.map((signal) => <p key={signal} className="text-sm text-neutral-700">{signal}</p>) : <p className="text-sm text-neutral-500">No conflicts recorded.</p>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

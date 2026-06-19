import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router-dom";
import { LoadingState } from "../../shared/ui/LoadingState";
import { intelligenceApi } from "./intelligence.api";

export function PublicIntelligenceReportPage() {
  const { reportId = "" } = useParams();
  const [caseId, setCaseId] = useState("");
  const { data: report, isLoading, refetch } = useQuery({
    queryKey: ["public-intelligence-report", reportId],
    queryFn: () => intelligenceApi.getPublicReport(reportId),
    enabled: Boolean(reportId)
  });

  if (isLoading || !report) return <LoadingState label="Loading public intelligence report" />;
  const currentReport = report;

  async function attach() {
    if (!caseId) return;
    await intelligenceApi.attachPublicReport(currentReport.id, caseId);
    await refetch();
  }

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Public Intelligence Report</h1>
        <p className="mt-1 text-sm text-neutral-600">Review status: {currentReport.officerReviewStatus}</p>
      </div>

      <div className="rounded border border-line bg-white p-4">
        <h2 className="mb-3 font-semibold">Attach Approved Intelligence</h2>
        <div className="flex flex-wrap gap-2">
          <input className="rounded border border-line px-3 py-2" placeholder="CASE-YYYY-NNNNNN" value={caseId} onChange={(event) => setCaseId(event.target.value)} />
          <button onClick={attach} className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">
            Attach to Case
          </button>
        </div>
      </div>

      <ReportBlock title="Person Summary" value={currentReport.personSummary} />
      <ReportBlock title="Known Aliases" value={currentReport.knownAliases} />
      <ReportBlock title="Connected Entities" value={currentReport.connectedEntities} />
      <ReportBlock title="Related Cases" value={currentReport.relatedCases} />
      <ReportBlock title="Public Mentions" value={currentReport.publicMentions} />
      <div className="rounded border border-line bg-white p-4">
        <h2 className="mb-3 font-semibold">Risk Indicators</h2>
        <p className="inline-flex rounded bg-neutral-100 px-2 py-1 text-sm font-medium">{currentReport.riskLevel}</p>
        <div className="mt-3 space-y-1 text-sm text-neutral-700">
          {currentReport.riskFactors.map((factor) => <p key={factor}>{factor}</p>)}
          {!currentReport.riskFactors.length ? <p>No elevated risk indicators.</p> : null}
        </div>
      </div>
      <ReportBlock title="Sources Used" value={currentReport.sourcesUsed} />
      <div className="rounded border border-line bg-white p-4">
        <h2 className="mb-3 font-semibold">Confidence Notes</h2>
        {currentReport.confidenceNotes.map((note) => <p key={note} className="mb-2 text-sm text-neutral-700">{note}</p>)}
      </div>
    </section>
  );
}

function ReportBlock({ title, value }: { title: string; value: unknown }) {
  return (
    <div className="rounded border border-line bg-white p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <pre className="overflow-auto rounded bg-neutral-50 p-3 text-xs text-neutral-700">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}

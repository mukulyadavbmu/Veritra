import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { ReportRecord } from "../cases/case.types";
import { reportApi } from "./report.api";

export function ReportViewerPage() {
  const { id = "" } = useParams();
  const [report, setReport] = useState<ReportRecord | null>(null);

  async function refresh() {
    setReport(await reportApi.get(id));
  }

  useEffect(() => {
    refresh().catch(console.error);
  }, [id]);

  if (!report) return <p className="text-sm text-neutral-600">Loading report...</p>;

  return (
    <section>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{report.reportType}</h1>
          <p className="mt-1 text-sm text-neutral-600">Version {report.version} | {report.status}</p>
        </div>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-2 text-sm" onClick={async () => { await reportApi.export(report.id, "JSON"); await refresh(); }}>
            <Download size={16} aria-hidden="true" />
            JSON
          </button>
          <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white" onClick={async () => { await reportApi.export(report.id, "PDF"); await refresh(); }}>
            <Download size={16} aria-hidden="true" />
            PDF
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <pre className="overflow-auto rounded border border-line bg-white p-4 text-xs leading-relaxed">
          {JSON.stringify(report.contentJson, null, 2)}
        </pre>
        <div className="rounded border border-line bg-white p-4">
          <h2 className="mb-3 font-semibold">Exports</h2>
          {report.exports.map((item) => (
            <div key={item.id} className="border-b border-line py-3 last:border-b-0">
              <p className="font-medium">{item.format}</p>
              <p className="break-all text-xs text-neutral-600">{item.storagePath}</p>
              <p className="text-xs text-neutral-500">{new Date(item.exportedAt).toLocaleString()}</p>
            </div>
          ))}
          {report.exports.length === 0 ? <p className="text-sm text-neutral-600">No exports yet.</p> : null}
        </div>
      </div>
    </section>
  );
}

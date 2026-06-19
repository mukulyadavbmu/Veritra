import { FilePlus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { ReportRecord } from "../cases/case.types";
import { reportApi } from "./report.api";

export function ReportsDashboardPage() {
  const [reports, setReports] = useState<ReportRecord[]>([]);

  useEffect(() => {
    reportApi.list().then(setReports).catch(console.error);
  }, []);

  return (
    <section>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Reports</h1>
          <p className="mt-1 text-sm text-neutral-600">Court preparation and investigation report versions.</p>
        </div>
        <Link to="/reports/generate" className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <FilePlus size={16} aria-hidden="true" />
          Generate
        </Link>
      </div>

      <div className="overflow-hidden rounded border border-line bg-white">
        {reports.map((report) => (
          <Link key={report.id} to={`/reports/${report.id}`} className="grid gap-2 border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50 md:grid-cols-[1fr_120px_160px]">
            <div>
              <p className="font-medium">{report.reportType}</p>
              <p className="text-sm text-neutral-600">Version {report.version}</p>
            </div>
            <p className="text-sm">{report.status}</p>
            <p className="text-sm">{new Date(report.generatedAt).toLocaleDateString()}</p>
          </Link>
        ))}
        {reports.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No reports generated.</p> : null}
      </div>
    </section>
  );
}

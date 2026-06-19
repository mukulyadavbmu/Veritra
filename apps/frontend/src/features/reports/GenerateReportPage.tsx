import { Save } from "lucide-react";
import { FormEvent, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import type { ReportType } from "../cases/case.types";
import { reportApi, reportTypes } from "./report.api";

export function GenerateReportPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState(params.get("caseId") ?? "");
  const [reportType, setReportType] = useState<ReportType>("CASE_SUMMARY");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const report = await reportApi.generate({ caseId, reportType });
    navigate(`/reports/${report.id}`);
  }

  return (
    <section>
      <h1 className="mb-5 text-2xl font-semibold">Generate Report</h1>
      <form onSubmit={onSubmit} className="grid gap-4 rounded border border-line bg-white p-5 md:grid-cols-[1fr_280px_auto]">
        <label>
          <span className="mb-1 block text-sm font-medium">Case ID</span>
          <input className="w-full rounded border border-line px-3 py-2" required value={caseId} onChange={(event) => setCaseId(event.target.value)} />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium">Report Type</span>
          <select className="w-full rounded border border-line px-3 py-2" value={reportType} onChange={(event) => setReportType(event.target.value as ReportType)}>
            {reportTypes.map((type) => <option key={type}>{type}</option>)}
          </select>
        </label>
        <button className="mt-6 inline-flex items-center justify-center gap-2 rounded bg-brand px-4 py-2 font-medium text-white">
          <Save size={16} aria-hidden="true" />
          Generate
        </button>
      </form>
    </section>
  );
}

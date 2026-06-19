import { Scale } from "lucide-react";
import { FormEvent, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { reportApi } from "./report.api";

export function CourtPackagePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [caseId, setCaseId] = useState(params.get("caseId") ?? "");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const report = await reportApi.generateCourtPackage(caseId);
    navigate(`/reports/${report.id}`);
  }

  return (
    <section>
      <h1 className="mb-5 text-2xl font-semibold">Court Submission Package</h1>
      <form onSubmit={onSubmit} className="flex max-w-xl gap-3 rounded border border-line bg-white p-5">
        <input className="w-full rounded border border-line px-3 py-2" required value={caseId} onChange={(event) => setCaseId(event.target.value)} placeholder="CASE-YYYY-NNNNNN" />
        <button className="inline-flex items-center gap-2 rounded bg-brand px-4 py-2 font-medium text-white">
          <Scale size={16} aria-hidden="true" />
          Generate
        </button>
      </form>
    </section>
  );
}

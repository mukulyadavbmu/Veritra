import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { missingPersonApi, type MissingPerson } from "./missing-person.api";

export function LeadManagementPage() {
  const { id = "" } = useParams();
  const [person, setPerson] = useState<MissingPerson | null>(null);
  useEffect(() => { missingPersonApi.get(id).then(setPerson).catch(console.error); }, [id]);
  if (!person) return <p className="text-sm text-neutral-600">Loading leads...</p>;
  return (
    <section className="rounded border border-line bg-white">
      <h1 className="border-b border-line px-4 py-3 font-semibold">Leads for {person.fullName}</h1>
      {person.leads.map((lead) => (
        <div key={lead.id} className="border-b border-line px-4 py-3 last:border-b-0">
          <p className="font-medium">{lead.source}</p>
          <p className="text-sm text-neutral-600">{lead.description}</p>
          <p className="text-xs text-neutral-500">{lead.status} | {lead.submittedBy} | Confidence {lead.confidence}</p>
        </div>
      ))}
    </section>
  );
}

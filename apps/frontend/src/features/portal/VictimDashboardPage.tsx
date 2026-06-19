import { Send } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { portalApi, type PortalDashboard } from "./portal.api";

export function VictimDashboardPage() {
  const [dashboard, setDashboard] = useState<PortalDashboard | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    portalApi.dashboard().then(setDashboard).catch(console.error);
  }, []);

  async function contact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await portalApi.contactInvestigator({ subject, message });
    setSubject("");
    setMessage("");
  }

  if (!dashboard) return <p className="text-sm text-neutral-600">Loading portal...</p>;

  return (
    <section className="space-y-4">
      <div className="rounded border border-line bg-white p-4">
        <p className="text-sm text-brand">{dashboard.case.caseId}</p>
        <h1 className="text-2xl font-semibold">{dashboard.case.title}</h1>
        <p className="mt-2 inline-flex rounded bg-neutral-100 px-3 py-1 text-sm font-medium">{dashboard.case.publicStatus}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded border border-line bg-white p-4">
          <h2 className="mb-3 font-semibold">Investigation Progress</h2>
          {dashboard.case.progress.map((item) => (
            <div key={`${item.title}-${item.occurredAt}`} className="border-b border-line py-2 last:border-b-0">
              <p className="text-sm font-medium">{item.title}</p>
              <p className="text-xs text-neutral-500">{new Date(item.occurredAt).toLocaleString()}</p>
            </div>
          ))}
          {dashboard.case.progress.length === 0 ? <p className="text-sm text-neutral-600">No public progress updates yet.</p> : null}
        </div>
        <form onSubmit={contact} className="rounded border border-line bg-white p-4">
          <h2 className="mb-3 font-semibold">Contact Investigator</h2>
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Subject" value={subject} onChange={(event) => setSubject(event.target.value)} required />
          <textarea className="mb-3 min-h-28 w-full rounded border border-line px-3 py-2" placeholder="Message" value={message} onChange={(event) => setMessage(event.target.value)} required />
          <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
            <Send size={16} aria-hidden="true" />
            Send
          </button>
        </form>
      </div>
    </section>
  );
}

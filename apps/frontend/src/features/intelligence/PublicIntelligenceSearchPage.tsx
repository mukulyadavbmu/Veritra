import { FormEvent, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { intelligenceApi } from "./intelligence.api";
import type { PublicSourceType } from "./intelligence.types";

const sourceTypes: PublicSourceType[] = [
  "PUBLIC_NEWS_MENTION",
  "PUBLIC_COURT_MENTION",
  "PUBLIC_REGISTRY",
  "PUBLIC_DIRECTORY",
  "PUBLIC_DOCUMENT"
];

export function PublicIntelligenceSearchPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [caseId, setCaseId] = useState(searchParams.get("caseId") ?? "");
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [alias, setAlias] = useState("");
  const [location, setLocation] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceType, setSourceType] = useState<PublicSourceType>("PUBLIC_NEWS_MENTION");
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const created = await intelligenceApi.createPublicSearch({
      caseId: caseId || undefined,
      name: name || undefined,
      phoneNumber: phoneNumber || undefined,
      email: email || undefined,
      username: username || undefined,
      vehicleNumber: vehicleNumber || undefined,
      alias: alias || undefined,
      location: location || undefined,
      sources: [{ sourceName, sourceUrl, sourceType, title, summary }]
    });
    navigate(`/intelligence/public/${created.id}`);
  }

  return (
    <section className="max-w-4xl">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">Public Intelligence Search</h1>
        <p className="mt-1 text-sm text-neutral-600">Record officer-reviewed public references. No crawling or autonomous surveillance is performed.</p>
      </div>

      <form onSubmit={onSubmit} className="grid gap-4 rounded border border-line bg-white p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <input className="rounded border border-line px-3 py-2" placeholder="Case ID (optional)" value={caseId} onChange={(event) => setCaseId(event.target.value)} />
          <input className="rounded border border-line px-3 py-2" placeholder="Name" value={name} onChange={(event) => setName(event.target.value)} />
          <input className="rounded border border-line px-3 py-2" placeholder="Phone number" value={phoneNumber} onChange={(event) => setPhoneNumber(event.target.value)} />
          <input className="rounded border border-line px-3 py-2" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />
          <input className="rounded border border-line px-3 py-2" placeholder="Username" value={username} onChange={(event) => setUsername(event.target.value)} />
          <input className="rounded border border-line px-3 py-2" placeholder="Vehicle number" value={vehicleNumber} onChange={(event) => setVehicleNumber(event.target.value)} />
          <input className="rounded border border-line px-3 py-2" placeholder="Alias" value={alias} onChange={(event) => setAlias(event.target.value)} />
          <input className="rounded border border-line px-3 py-2" placeholder="Location" value={location} onChange={(event) => setLocation(event.target.value)} />
        </div>

        <div className="border-t border-line pt-4">
          <h2 className="mb-3 font-semibold">Public Source Reference</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <input className="rounded border border-line px-3 py-2" required placeholder="Source name" value={sourceName} onChange={(event) => setSourceName(event.target.value)} />
            <input className="rounded border border-line px-3 py-2" required placeholder="Source URL" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} />
            <select className="rounded border border-line px-3 py-2" value={sourceType} onChange={(event) => setSourceType(event.target.value as PublicSourceType)}>
              {sourceTypes.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
            <input className="rounded border border-line px-3 py-2" placeholder="Mention title" value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <textarea className="mt-3 min-h-28 w-full rounded border border-line px-3 py-2" placeholder="Public mention summary" value={summary} onChange={(event) => setSummary(event.target.value)} />
        </div>

        <button className="inline-flex w-fit items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          <Search size={16} aria-hidden="true" />
          Save Search
        </button>
      </form>
    </section>
  );
}

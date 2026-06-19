import { Plus, Search } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { missingPersonApi, type MissingPerson } from "./missing-person.api";

export function MissingPersonsDashboardPage() {
  const [items, setItems] = useState<MissingPerson[]>([]);
  const [query, setQuery] = useState("");
  const [params] = useSearchParams();
  const [form, setForm] = useState({ caseId: "", fullName: "", age: "", gender: "", lastSeenAt: "", city: "", state: "", physicalDescription: "", clothingDescription: "", photoUrl: "" });

  async function refresh() {
    setItems(await missingPersonApi.list());
  }

  useEffect(() => { refresh().catch(console.error); }, []);
  useEffect(() => {
    const caseId = params.get("caseId");
    if (caseId) setForm((current) => ({ ...current, caseId }));
  }, [params]);

  const filtered = useMemo(() => items.filter((item) => item.fullName.toLowerCase().includes(query.toLowerCase()) || item.case?.caseId.includes(query)), [items, query]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await missingPersonApi.create({
      caseId: form.caseId,
      fullName: form.fullName,
      age: form.age ? Number(form.age) : undefined,
      gender: form.gender || undefined,
      photoUrl: form.photoUrl || undefined,
      lastKnownLocation: { city: form.city, state: form.state },
      lastSeenAt: new Date(form.lastSeenAt).toISOString(),
      physicalDescription: form.physicalDescription || undefined,
      clothingDescription: form.clothingDescription || undefined,
      status: "MISSING"
    });
    setForm({ caseId: "", fullName: "", age: "", gender: "", lastSeenAt: "", city: "", state: "", physicalDescription: "", clothingDescription: "", photoUrl: "" });
    await refresh();
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-sm font-medium text-brand">Missing Person Intelligence</p>
          <h1 className="text-2xl font-semibold">Missing Persons</h1>
        </div>
        <label className="flex items-center gap-2 rounded border border-line bg-white px-3 py-2">
          <Search size={16} aria-hidden="true" />
          <input className="bg-transparent text-sm outline-none" placeholder="Search name or case" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>

      <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
        <form onSubmit={create} className="rounded border border-line bg-white p-4">
          <h2 className="mb-4 font-semibold">Register Missing Person</h2>
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Case ID" value={form.caseId} onChange={(e) => setForm({ ...form, caseId: e.target.value })} required />
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          <div className="mb-3 grid gap-3 sm:grid-cols-2">
            <input className="rounded border border-line px-3 py-2" placeholder="Age" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
            <input className="rounded border border-line px-3 py-2" placeholder="Gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} />
          </div>
          <input className="mb-3 w-full rounded border border-line px-3 py-2" type="datetime-local" value={form.lastSeenAt} onChange={(e) => setForm({ ...form, lastSeenAt: e.target.value })} required />
          <div className="mb-3 grid gap-3 sm:grid-cols-2">
            <input className="rounded border border-line px-3 py-2" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <input className="rounded border border-line px-3 py-2" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </div>
          <input className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Photo URL" value={form.photoUrl} onChange={(e) => setForm({ ...form, photoUrl: e.target.value })} />
          <textarea className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Physical description" value={form.physicalDescription} onChange={(e) => setForm({ ...form, physicalDescription: e.target.value })} />
          <textarea className="mb-3 w-full rounded border border-line px-3 py-2" placeholder="Clothing description" value={form.clothingDescription} onChange={(e) => setForm({ ...form, clothingDescription: e.target.value })} />
          <button className="inline-flex items-center gap-2 rounded bg-brand px-3 py-2 text-sm font-medium text-white">
            <Plus size={16} aria-hidden="true" />
            Register
          </button>
        </form>

        <div className="rounded border border-line bg-white">
          {filtered.map((item) => (
            <Link key={item.id} to={`/missing-persons/${item.id}`} className="block border-b border-line px-4 py-3 last:border-b-0 hover:bg-neutral-50">
              <p className="text-sm font-semibold text-brand">{item.case?.caseId}</p>
              <p className="font-medium">{item.fullName}</p>
              <p className="text-sm text-neutral-600">{item.status} | Last seen {new Date(item.lastSeenAt).toLocaleString()} | {item.leads.length} leads</p>
            </Link>
          ))}
          {filtered.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No missing persons found.</p> : null}
        </div>
      </div>
    </section>
  );
}

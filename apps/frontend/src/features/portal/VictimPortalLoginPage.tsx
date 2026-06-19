import { ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { portalApi } from "./portal.api";

export function VictimPortalLoginPage() {
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await portalApi.login(token);
      navigate("/portal/dashboard");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Login failed.");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded border border-line bg-white p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded bg-brand text-white">
            <ShieldCheck size={20} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Veritra Portal</h1>
            <p className="text-sm text-neutral-600">Victim and witness access</p>
          </div>
        </div>
        {error ? <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
        <label className="mb-2 block text-sm font-medium">Access token</label>
        <input className="mb-4 w-full rounded border border-line px-3 py-2" value={token} onChange={(event) => setToken(event.target.value)} required />
        <button className="w-full rounded bg-brand px-3 py-2 text-sm font-medium text-white">Open Portal</button>
      </form>
    </main>
  );
}

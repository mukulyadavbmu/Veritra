import { FormEvent, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../shared/auth/AuthProvider";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    try {
      await login(email, password);
      navigate("/dashboard", { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to sign in.");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-surface px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded border border-line bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded bg-brand text-white">
            <ShieldCheck size={22} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Veritra</h1>
            <p className="text-sm text-neutral-600">Secure investigation workspace</p>
          </div>
        </div>

        <label className="mb-4 block">
          <span className="mb-1 block text-sm font-medium">Email</span>
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded border border-line px-3 py-2 outline-none focus:border-brand"
            type="email"
            autoComplete="email"
            required
          />
        </label>

        <label className="mb-5 block">
          <span className="mb-1 block text-sm font-medium">Password</span>
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded border border-line px-3 py-2 outline-none focus:border-brand"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>

        {error ? <p className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

        <button type="submit" className="w-full rounded bg-brand px-4 py-2 font-medium text-white hover:bg-[#1d574b]">
          Sign in
        </button>
      </form>
    </main>
  );
}

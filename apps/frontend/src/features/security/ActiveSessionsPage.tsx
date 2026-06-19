import { useQuery } from "@tanstack/react-query";
import { LoadingState } from "../../shared/ui/LoadingState";
import { securityApi } from "./security.api";

export function ActiveSessionsPage() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["active-sessions"],
    queryFn: securityApi.activeSessions
  });

  async function revoke(sessionId: string) {
    await securityApi.revokeSession(sessionId);
    await refetch();
  }

  async function logoutAll() {
    await securityApi.logoutAllDevices();
    await refetch();
  }

  if (isLoading || !data) return <LoadingState label="Loading active sessions" />;

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Active Sessions</h1>
          <p className="mt-1 text-sm text-neutral-600">Refresh-token backed sessions currently active for this account.</p>
        </div>
        <button type="button" onClick={logoutAll} className="rounded bg-brand px-3 py-2 text-sm font-medium text-white">
          Logout All Devices
        </button>
      </div>
      <div className="rounded border border-line bg-white">
        {data.map((session) => (
          <div key={session.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
            <div>
              <p className="font-medium">{session.deviceInfo?.ipAddress ?? "Unknown IP"}</p>
              <p className="max-w-3xl truncate text-sm text-neutral-600">{session.deviceInfo?.userAgent ?? "Unknown device"}</p>
              <p className="text-xs text-neutral-500">Issued {new Date(session.issuedAt).toLocaleString()} | Expires {new Date(session.expiresAt).toLocaleString()}</p>
            </div>
            <button type="button" onClick={() => revoke(session.id)} className="rounded border border-line px-3 py-2 text-sm">
              Revoke
            </button>
          </div>
        ))}
        {!data.length ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No active sessions.</p> : null}
      </div>
    </section>
  );
}

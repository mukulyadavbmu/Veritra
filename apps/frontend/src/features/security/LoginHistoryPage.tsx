import { useQuery } from "@tanstack/react-query";
import { LoadingState } from "../../shared/ui/LoadingState";
import { securityApi } from "./security.api";

export function LoginHistoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["login-history"],
    queryFn: securityApi.loginHistory
  });

  if (isLoading || !data) return <LoadingState label="Loading login history" />;

  return (
    <section>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">Login History</h1>
        <p className="mt-1 text-sm text-neutral-600">Recent authentication attempts for this account.</p>
      </div>
      <div className="overflow-hidden rounded border border-line bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">IP Address</th>
              <th className="px-4 py-3">User Agent</th>
              <th className="px-4 py-3">Result</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="px-4 py-3">{new Date(row.loginTime).toLocaleString()}</td>
                <td className="px-4 py-3">{row.ipAddress ?? "Unknown"}</td>
                <td className="max-w-md truncate px-4 py-3 text-neutral-600">{row.userAgent ?? "Unknown"}</td>
                <td className="px-4 py-3">{row.success ? "Success" : "Failed"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.length ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No login history recorded.</p> : null}
      </div>
    </section>
  );
}

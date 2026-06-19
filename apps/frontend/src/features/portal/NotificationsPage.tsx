import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { portalApi, type PortalNotification } from "./portal.api";

export function NotificationsPage() {
  const [items, setItems] = useState<PortalNotification[]>([]);

  async function refresh() {
    setItems(await portalApi.notifications());
  }

  useEffect(() => {
    refresh().catch(console.error);
  }, []);

  return (
    <section className="rounded border border-line bg-white">
      <h1 className="border-b border-line px-4 py-3 font-semibold">Notifications</h1>
      {items.map((item) => (
        <div key={item.id} className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
          <div>
            <p className="font-medium">{item.title}</p>
            <p className="text-sm text-neutral-600">{item.message}</p>
            <p className="text-xs text-neutral-500">{item.type} | {new Date(item.createdAt).toLocaleString()}</p>
          </div>
          {!item.readAt ? (
            <button type="button" onClick={async () => { await portalApi.markNotificationRead(item.id); await refresh(); }} className="inline-flex items-center gap-2 rounded border border-line px-3 py-2 text-sm">
              <CheckCircle2 size={16} aria-hidden="true" />
              Mark Read
            </button>
          ) : null}
        </div>
      ))}
      {items.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No notices.</p> : null}
    </section>
  );
}

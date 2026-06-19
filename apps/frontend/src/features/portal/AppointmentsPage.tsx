import { useEffect, useState } from "react";
import { portalApi, type PortalAppointment } from "./portal.api";

export function AppointmentsPage() {
  const [items, setItems] = useState<PortalAppointment[]>([]);
  useEffect(() => {
    portalApi.appointments().then(setItems).catch(console.error);
  }, []);
  return (
    <section className="rounded border border-line bg-white">
      <h1 className="border-b border-line px-4 py-3 font-semibold">Appointments</h1>
      {items.map((item) => (
        <div key={item.id} className="border-b border-line px-4 py-3 last:border-b-0">
          <p className="font-medium">{item.type.replace(/_/g, " ")}</p>
          <p className="text-sm text-neutral-600">{new Date(item.scheduledAt).toLocaleString()} | {item.location}</p>
          <p className="text-xs text-neutral-500">{item.status}</p>
        </div>
      ))}
      {items.length === 0 ? <p className="px-4 py-8 text-center text-sm text-neutral-600">No appointments scheduled.</p> : null}
    </section>
  );
}

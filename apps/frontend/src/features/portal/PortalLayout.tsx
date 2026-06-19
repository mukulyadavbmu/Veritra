import { Bell, CalendarDays, FileUp, LayoutDashboard, LogOut, SearchX } from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { portalSession } from "./portal.api";

export function PortalLayout() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-surface text-ink">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-lg font-semibold">Veritra Portal</p>
            <p className="text-xs text-neutral-600">One Platform. Every Investigation.</p>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded border border-line px-3 py-2 text-sm"
            onClick={() => {
              portalSession.clear();
              navigate("/portal/login");
            }}
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-5 md:grid-cols-[220px_1fr]">
        <nav className="space-y-1">
          <PortalLink to="/portal/dashboard" icon={LayoutDashboard} label="Dashboard" />
          <PortalLink to="/portal/appointments" icon={CalendarDays} label="Appointments" />
          <PortalLink to="/portal/documents" icon={FileUp} label="Documents" />
          <PortalLink to="/portal/missing-persons" icon={SearchX} label="Missing Persons" />
          <PortalLink to="/portal/notifications" icon={Bell} label="Notifications" />
        </nav>
        <Outlet />
      </div>
    </div>
  );
}

function PortalLink({ to, icon: Icon, label }: { to: string; icon: typeof LayoutDashboard; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded px-3 py-2 text-sm ${isActive ? "bg-brand text-white" : "text-neutral-700 hover:bg-neutral-100"}`
      }
    >
      <Icon size={17} aria-hidden="true" />
      {label}
    </NavLink>
  );
}

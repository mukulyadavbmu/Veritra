import { BarChart3, Brain, BriefcaseBusiness, Camera, Database, FileClock, FileText, LayoutDashboard, LogOut, Menu, MonitorCog, SearchX, Shield, UsersRound, X } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/cases", label: "Cases", icon: BriefcaseBusiness },
  { to: "/evidence", label: "Evidence", icon: Database },
  { to: "/crime-scenes", label: "Crime Scenes", icon: Camera },
  { to: "/reports", label: "Reports", icon: FileText },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/portal-management", label: "Portal", icon: UsersRound },
  { to: "/missing-persons", label: "Missing Persons", icon: SearchX },
  { to: "/intelligence", label: "Intelligence", icon: Brain },
  { to: "/intelligence/public", label: "Public Intel", icon: SearchX },
  { to: "/security/login-history", label: "Login History", icon: FileClock },
  { to: "/security/sessions", label: "Sessions", icon: MonitorCog }
];

export function AppLayout() {
  const { logout, user } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navigation = (
    <nav className="space-y-1">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileNavOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded px-3 py-2 text-sm ${
              isActive ? "bg-brand text-white" : "text-neutral-700 hover:bg-neutral-100"
            }`
          }
        >
          <Icon size={17} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-surface text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-white px-4 py-5 md:block">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded bg-brand text-white">
            <Shield size={21} aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-semibold leading-none">Veritra</p>
            <p className="mt-1 text-xs text-neutral-600">One Platform. Every Investigation.</p>
          </div>
        </div>

        {navigation}

        <div className="absolute inset-x-4 bottom-5 border-t border-line pt-4">
          <p className="truncate text-sm font-medium">{user?.email ?? "Authenticated user"}</p>
          <p className="mb-3 text-xs text-neutral-600">{user?.role ?? "Role pending session load"}</p>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded border border-line px-3 py-2 text-sm hover:bg-neutral-50"
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-line bg-white px-4 py-3 md:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded bg-brand text-white">
              <Shield size={19} aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold leading-none">Veritra</p>
              <p className="mt-1 text-xs text-neutral-600">One Platform. Every Investigation.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            className="rounded border border-line p-2"
            aria-label="Toggle navigation"
          >
            {mobileNavOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
        {mobileNavOpen ? <div className="mt-3 max-h-[70vh] overflow-y-auto border-t border-line pt-3">{navigation}</div> : null}
      </header>

      <main className="md:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

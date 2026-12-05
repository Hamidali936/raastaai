import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Menu, X, Route } from "lucide-react";
import BackendStatus from "./BackendStatus";
import OfflineBanner from "./OfflineBanner";

const links = [
  { to: "/", label: "Home" },
  { to: "/report", label: "Report Road Damage" },
  { to: "/detect", label: "AI Detection Studio" },
  { to: "/map", label: "Hazard Map" },
  { to: "/my-reports", label: "My Reports" },
  // The admin dashboard is deliberately not linked here. Operators open the
  // hidden path directly (see services/config.js and the README).
  { to: "/about", label: "About" },
];

const linkClass = ({ isActive }) =>
  `block whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-teal-500 text-white" : "text-slate-200 hover:bg-navy-700"
  }`;

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col">
      <OfflineBanner />
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Route className="text-teal-500" size={26} />
            <span className="text-xl font-bold tracking-tight">RaastaAI</span>
          </div>
          <nav className="hidden items-center gap-1 xl:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass} end={l.to === "/"}>{l.label}</NavLink>
            ))}
          </nav>
          <div className="hidden xl:block"><BackendStatus /></div>
          <button className="xl:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav className="space-y-1 px-4 pb-4 xl:hidden">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass} end={l.to === "/"} onClick={() => setOpen(false)}>{l.label}</NavLink>
            ))}
            <div className="pt-2"><BackendStatus /></div>
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t bg-slate-50 py-4 text-center text-xs text-slate-500">
        RaastaAI is a decision-support tool. It does not replace professional road inspections or government authorities.
      </footer>
    </div>
  );
}

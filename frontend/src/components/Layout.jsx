import { useEffect, useState } from "react";
import { NavLink, useLocation, useOutlet } from "react-router-dom";
import { Menu, X, Route, ArrowRight, Github } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import BackendStatus from "./BackendStatus";
import OfflineBanner from "./OfflineBanner";
import { EASE } from "./motion";

const links = [
  { to: "/", label: "Home" },
  { to: "/report", label: "Report damage" },
  { to: "/detect", label: "AI studio" },
  { to: "/map", label: "Hazard map" },
  { to: "/my-reports", label: "My reports" },
  // The admin dashboard is deliberately not linked here. Operators open the
  // hidden path directly (see services/config.js and the README).
  { to: "/about", label: "About" },
];

const linkClass = ({ isActive }) =>
  `relative inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
    isActive
      ? "bg-brand-50 text-brand-800"
      : "text-muted hover:bg-surface-muted hover:text-ink"
  }`;

const footerLink =
  "inline-flex items-center text-muted transition-[color,transform] duration-150 hover:translate-x-0.5 hover:text-ink";

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const outlet = useOutlet();

  // Close the mobile panel whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <OfflineBanner />

      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <NavLink to="/" className="group flex shrink-0 items-center gap-2.5 rounded-lg" aria-label="RaastaAI home">
            <motion.span
              className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white"
              whileHover={{ rotate: -8, scale: 1.06 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            >
              <Route size={20} aria-hidden />
            </motion.span>
            <span className="text-lg font-semibold tracking-tight text-ink transition-colors group-hover:text-brand-800">
              RaastaAI
            </span>
          </NavLink>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass} end={l.to === "/"}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden xl:block">
              <BackendStatus />
            </div>
            <NavLink to="/report" className="btn-primary group hidden h-9 min-h-9 px-3.5 sm:inline-flex">
              Report damage
              <ArrowRight size={15} className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </NavLink>
            <button
              type="button"
              className="btn-outline size-10 min-h-10 p-0 lg:hidden"
              onClick={() => setOpen((s) => !s)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={open ? "close" : "open"}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="grid place-items-center"
                >
                  {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="mobile-nav"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.26, ease: EASE }}
              className="overflow-hidden border-t border-line bg-surface lg:hidden"
            >
              <nav className="mx-auto max-w-6xl space-y-1 px-4 py-3 sm:px-6" aria-label="Mobile navigation">
                {links.map((l) => (
                  <NavLink
                    key={l.to}
                    to={l.to}
                    end={l.to === "/"}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                        isActive ? "bg-brand-50 text-brand-800" : "text-ink-soft hover:bg-surface-muted"
                      }`
                    }
                  >
                    {l.label}
                    <ArrowRight size={15} className="text-muted" aria-hidden />
                  </NavLink>
                ))}
                <div className="flex items-center justify-between gap-3 border-t border-line px-3 pt-3">
                  <BackendStatus />
                  <NavLink to="/report" className="btn-primary h-10 min-h-10 px-4" onClick={() => setOpen(false)}>
                    Report damage
                  </NavLink>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
        >
          {outlet}
        </motion.div>
      </main>

      <footer className="mt-12 border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
            <div className="max-w-md">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-white">
                  <Route size={16} aria-hidden />
                </span>
                <span className="font-semibold tracking-tight">RaastaAI</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-muted">
                Detect the danger. Prioritize the repair. Make every road safer. A citizen-powered,
                offline-first road hazard reporting prototype built for Jugaad 2.0.
              </p>
              <p className="mt-3 text-xs leading-5 text-muted">
                Decision-support tool — it does not replace professional road inspections or government authorities.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-8 text-sm sm:gap-12">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink">Use</p>
                <ul className="mt-3 space-y-2">
                  <li><NavLink to="/report" className={footerLink}>Report damage</NavLink></li>
                  <li><NavLink to="/map" className={footerLink}>Hazard map</NavLink></li>
                  <li><NavLink to="/detect" className={footerLink}>AI detection</NavLink></li>
                  <li><NavLink to="/my-reports" className={footerLink}>My reports</NavLink></li>
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink">Project</p>
                <ul className="mt-3 space-y-2">
                  <li><NavLink to="/about" className={footerLink}>About &amp; methodology</NavLink></li>
                  <li><NavLink to="/about" className={footerLink}>Privacy</NavLink></li>
                  <li>
                    <a
                      href="https://github.com/Hamidali936/raastaai"
                      target="_blank"
                      rel="noreferrer"
                      className={`${footerLink} gap-1.5`}
                    >
                      <Github size={14} aria-hidden /> Source code
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-8 border-t border-line pt-5 text-xs text-muted">
            © {new Date().getFullYear()} RaastaAI · OpenStreetMap contributors (ODbL) · Built with open-source tools.
          </div>
        </div>
      </footer>
    </div>
  );
}

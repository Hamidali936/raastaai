import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Clock, Eye, FileText, Loader2, LogOut, Search, ShieldCheck } from "lucide-react";
import Charts from "../components/admin/Charts";
import IncidentDrawer from "../components/admin/IncidentDrawer";
import LoginForm from "../components/admin/LoginForm";
import { PriorityBadge, SampleTag, StatusPill } from "../components/Badges";
import { CountUp, EASE, Reveal, Stagger, StaggerItem } from "../components/motion";
import { useAuth } from "../context/AuthContext";
import { errorMessage, getAnalytics, listReports, updateReport } from "../services/api";
import { CATEGORIES, fmtDate } from "../services/constants";

const STATS = [
  { key: "total_reports", label: "Total reports", tone: "text-ink", icon: FileText },
  { key: "pending_reports", label: "Pending review", tone: "text-amber-600", icon: Clock },
  { key: "verified_incidents", label: "Verified incidents", tone: "text-brand-700", icon: ShieldCheck },
  { key: "critical_hazards", label: "Critical hazards", tone: "text-red-600", icon: AlertTriangle },
  { key: "resolved_incidents", label: "Resolved", tone: "text-emerald-600", icon: CheckCircle2 },
];

export default function AdminPage() {
  const { user, ready, logout } = useAuth();
  if (!ready) return <p className="text-sm text-muted">Loading…</p>;
  if (!user) return <LoginForm />;
  if (user.role !== "admin")
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-6 text-center">
        <p className="font-semibold text-red-700">Administrator access required</p>
        <p className="mt-1 text-sm leading-6 text-muted">You are signed in as {user.email}, which is not an administrator.</p>
        <button className="btn-outline mt-4" onClick={logout}>Sign out</button>
      </div>
    );
  return <Dashboard user={user} logout={logout} />;
}

function Dashboard({ user, logout }) {
  const [stats, setStats] = useState(null);
  const [list, setList] = useState({ items: [], total: 0 });
  const [filters, setFilters] = useState({ verification_status: "", priority_level: "", damage_category: "", sort: "date", q: "" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const pageSize = 10;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, page_size: pageSize, sort: filters.sort };
      ["verification_status", "priority_level", "damage_category", "q"].forEach((k) => filters[k] && (params[k] = filters[k]));
      const [a, l] = await Promise.all([getAnalytics(), listReports(params)]);
      setStats(a);
      setList(l);
      setError("");
    } catch (e) {
      setError(errorMessage(e, "Could not load the dashboard."));
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  const setF = (k) => (e) => { setPage(1); setFilters((f) => ({ ...f, [k]: e.target.value })); };
  const quickVerify = async (id) => {
    try { await updateReport(id, { verification_status: "verified" }); load(); } catch (e) { setError(errorMessage(e)); }
  };
  const pages = Math.max(1, Math.ceil(list.total / pageSize));
  const s = stats?.summary;

  return (
    <div className="space-y-6">
      <Reveal className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Operator area</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Admin dashboard</h1>
          <p className="mt-1 text-sm text-muted">Signed in as {user.name}</p>
        </div>
        <button className="btn-outline" onClick={logout}><LogOut size={16} aria-hidden /> Sign out</button>
      </Reveal>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {stats?.includes_sample_data && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <b>Sample data included:</b> {s.sample_data_reports} incident(s) are demo records at invented locations, labelled
          “Sample data”. Statistics below include them.
        </p>
      )}

      {s && (
        <Stagger className="grid grid-cols-2 gap-3 lg:grid-cols-5" amount={0.25}>
          {STATS.map(({ key, label, tone, icon: Icon }) => (
            <StaggerItem key={key} className="group rounded-2xl border border-line bg-surface p-4 transition-colors duration-200 hover:border-brand-200">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
                <Icon size={15} className={`${tone} transition-transform duration-200 group-hover:scale-110`} aria-hidden />
              </div>
              <p className={`mt-2 text-3xl font-semibold tabular-nums ${tone}`}><CountUp value={s[key]} /></p>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      {stats && <Reveal><Charts data={stats} /></Reveal>}

      <Reveal as="section" className="rounded-2xl border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-sm font-semibold text-ink">Incidents</h2>
          <div className="flex items-center gap-2 text-sm text-muted">
            {loading && <Loader2 className="animate-spin" size={16} aria-hidden />}
            {list.total} incident{list.total === 1 ? "" : "s"}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2.5 px-5 py-4">
          <div className="relative min-w-[11rem] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              className="input pl-9"
              placeholder="Search id or landmark…"
              value={filters.q}
              onChange={setF("q")}
              aria-label="Search"
            />
          </div>
          <select className="input max-w-[10rem]" value={filters.verification_status} onChange={setF("verification_status")} aria-label="Verification">
            <option value="">All verification</option><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option>
          </select>
          <select className="input max-w-[9rem]" value={filters.priority_level} onChange={setF("priority_level")} aria-label="Priority">
            <option value="">All priorities</option>{["Critical", "High", "Medium", "Low"].map((l) => <option key={l}>{l}</option>)}
          </select>
          <select className="input max-w-[11rem]" value={filters.damage_category} onChange={setF("damage_category")} aria-label="Category">
            <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select>
          <select className="input max-w-[10rem]" value={filters.sort} onChange={setF("sort")} aria-label="Sort">
            <option value="date">Newest first</option><option value="priority">Highest priority</option>
          </select>
        </div>

        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Damage</th>
                <th className="px-4 py-2.5 font-medium">Location</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Submitted</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((i, idx) => (
                <motion.tr
                  key={i.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: Math.min(idx, 8) * 0.03, ease: EASE }}
                  className="border-t border-line transition-colors hover:bg-surface-muted/60"
                >
                  <td className="px-4 py-2.5 font-mono text-xs">
                    #{i.id}
                    {i.group_size > 1 && (
                      <span title="Potential duplicates" className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800">×{i.group_size}</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5">{i.category_label} {i.is_demo && <SampleTag />}</td>
                  <td className="max-w-[200px] truncate px-4 py-2.5 text-ink-soft">
                    {i.landmark || (i.latitude !== null ? `${i.latitude.toFixed(4)}, ${i.longitude.toFixed(4)}` : "-")}
                  </td>
                  <td className="px-4 py-2.5"><PriorityBadge level={i.priority_level} score={i.priority_score} /></td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">{fmtDate(i.created_at)}</td>
                  <td className="px-4 py-2.5"><StatusPill verification={i.verification_status} maintenance={i.maintenance_status} /></td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <div className="flex gap-1.5">
                      <button className="btn-outline h-8 min-h-8 px-2.5 text-xs" onClick={() => setSelected(i.id)}>
                        <Eye size={14} aria-hidden /> View
                      </button>
                      {i.verification_status === "pending" && (
                        <button className="btn-primary h-8 min-h-8 px-2.5 text-xs" onClick={() => quickVerify(i.id)}>Verify</button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
              {!list.items.length && !loading && (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-sm text-muted">No incidents match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-muted">
          <span>{list.total} incident{list.total === 1 ? "" : "s"}</span>
          <div className="flex items-center gap-2">
            <button className="btn-outline h-8 min-h-8 px-3 text-xs" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="text-xs tabular-nums">Page {page} / {pages}</span>
            <button className="btn-outline h-8 min-h-8 px-3 text-xs" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      </Reveal>

      {selected && <IncidentDrawer id={selected} onClose={() => setSelected(null)} onChanged={load} />}
    </div>
  );
}

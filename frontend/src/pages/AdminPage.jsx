import { useCallback, useEffect, useState } from "react";
import { Eye, Loader2, LogOut } from "lucide-react";
import Charts from "../components/admin/Charts";
import IncidentDrawer from "../components/admin/IncidentDrawer";
import LoginForm from "../components/admin/LoginForm";
import { PriorityBadge, SampleTag, StatusPill } from "../components/Badges";
import { useAuth } from "../context/AuthContext";
import { errorMessage, getAnalytics, listReports, updateReport } from "../services/api";
import { CATEGORIES, fmtDate } from "../services/constants";

const Card = ({ label, value, tone }) => (
  <div className="card">
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
    <p className={`mt-1 text-3xl font-extrabold ${tone}`}>{value}</p>
  </div>
);

export default function AdminPage() {
  const { user, ready, logout } = useAuth();
  if (!ready) return <p className="text-sm text-slate-500">Loading…</p>;
  if (!user) return <LoginForm />;
  if (user.role !== "admin")
    return (
      <div className="card mx-auto max-w-md text-center">
        <p className="font-semibold text-critical">Administrator access required</p>
        <p className="mt-1 text-sm text-slate-600">You are signed in as {user.email}, which is not an administrator.</p>
        <button className="btn-secondary mt-3" onClick={logout}>Sign out</button>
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-navy-900">Admin Dashboard</h1><p className="text-sm text-slate-600">Signed in as {user.name}</p></div>
        <button className="btn-secondary" onClick={logout}><LogOut size={16} /> Sign out</button>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {stats?.includes_sample_data && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><b>Sample data included:</b> {s.sample_data_reports} incident(s) are demo records at invented locations, labelled “Sample data”. Statistics below include them.</p>
      )}

      {s && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <Card label="Total reports" value={s.total_reports} tone="text-navy-900" />
          <Card label="Pending review" value={s.pending_reports} tone="text-amber-600" />
          <Card label="Verified incidents" value={s.verified_incidents} tone="text-teal-600" />
          <Card label="Critical hazards" value={s.critical_hazards} tone="text-critical" />
          <Card label="Resolved" value={s.resolved_incidents} tone="text-resolved" />
        </div>
      )}

      {stats && <Charts data={stats} />}

      <section className="card">
        <h2 className="font-semibold text-navy-900">Incidents</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <input className="input max-w-[200px]" placeholder="Search id / landmark…" value={filters.q} onChange={setF("q")} aria-label="Search" />
          <select className="input max-w-[170px]" value={filters.verification_status} onChange={setF("verification_status")} aria-label="Verification">
            <option value="">All verification</option><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option></select>
          <select className="input max-w-[150px]" value={filters.priority_level} onChange={setF("priority_level")} aria-label="Priority">
            <option value="">All priorities</option>{["Critical", "High", "Medium", "Low"].map((l) => <option key={l}>{l}</option>)}</select>
          <select className="input max-w-[190px]" value={filters.damage_category} onChange={setF("damage_category")} aria-label="Category">
            <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}</select>
          <select className="input max-w-[170px]" value={filters.sort} onChange={setF("sort")} aria-label="Sort"><option value="date">Newest first</option><option value="priority">Highest priority</option></select>
          {loading && <Loader2 className="mt-2 animate-spin text-slate-400" size={18} />}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-2">ID</th><th>Damage</th><th>Location</th><th>Priority</th><th>Submitted</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {list.items.map((i) => (
                <tr key={i.id} className="border-b last:border-0">
                  <td className="py-2 font-mono">#{i.id}{i.group_size > 1 && <span title="Potential duplicates" className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-800">×{i.group_size}</span>}</td>
                  <td>{i.category_label} {i.is_demo && <SampleTag />}</td>
                  <td className="max-w-[200px] truncate">{i.landmark || (i.latitude !== null ? `${i.latitude.toFixed(4)}, ${i.longitude.toFixed(4)}` : "-")}</td>
                  <td><PriorityBadge level={i.priority_level} score={i.priority_score} /></td>
                  <td className="whitespace-nowrap text-xs">{fmtDate(i.created_at)}</td>
                  <td><StatusPill verification={i.verification_status} maintenance={i.maintenance_status} /></td>
                  <td className="whitespace-nowrap">
                    <button className="btn-secondary px-2 py-1 text-xs" onClick={() => setSelected(i.id)}><Eye size={14} /> View</button>{" "}
                    {i.verification_status === "pending" && <button className="btn-primary px-2 py-1 text-xs" onClick={() => quickVerify(i.id)}>Verify</button>}
                  </td>
                </tr>
              ))}
              {!list.items.length && !loading && <tr><td colSpan={7} className="py-6 text-center text-slate-500">No incidents match these filters.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
          <span>{list.total} incident{list.total === 1 ? "" : "s"}</span>
          <div className="flex items-center gap-2">
            <button className="btn-secondary px-3 py-1" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} / {pages}</span>
            <button className="btn-secondary px-3 py-1" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      </section>

      {selected && <IncidentDrawer id={selected} onClose={() => setSelected(null)} onChanged={load} />}
    </div>
  );
}

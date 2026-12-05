import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, CloudOff, Loader2, RefreshCw, TriangleAlert, Trash2 } from "lucide-react";
import { PriorityBadge, StatusPill } from "../components/Badges";
import useOnlineStatus from "../hooks/useOnlineStatus";
import useReportQueue from "../hooks/useReportQueue";
import { refreshServerStatuses, removeReport, retryReport, syncAll } from "../offline/queue";
import { categoryLabel, fmtDate } from "../services/constants";

const SYNC = {
  pending: { text: "Saved Offline – Waiting for Internet", cls: "bg-orange-100 text-orange-800", Icon: CloudOff },
  syncing: { text: "Uploading…", cls: "bg-blue-100 text-blue-800", Icon: Loader2 },
  synced: { text: "Synchronized", cls: "bg-green-100 text-green-800", Icon: CheckCircle2 },
  failed: { text: "Failed – rejected by server", cls: "bg-red-100 text-red-800", Icon: TriangleAlert },
};

export default function MyReportsPage() {
  const online = useOnlineStatus();
  const { reports, loading } = useReportQueue();
  const [confirmId, setConfirmId] = useState(null);

  useEffect(() => { refreshServerStatuses(); }, [online]);

  const waiting = reports.filter((r) => r.status === "pending" || r.status === "failed").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">My Reports</h1>
          <p className="mt-1 text-sm text-slate-600">Reports submitted from this device and their synchronization status. They are kept here until the server confirms receipt.</p>
        </div>
        <button className="btn-secondary" disabled={!online || !waiting} onClick={syncAll}><RefreshCw size={16} /> Sync now{waiting ? ` (${waiting})` : ""}</button>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading…</p>}
      {!loading && reports.length === 0 && (
        <div className="card text-center text-sm text-slate-600">No reports on this device yet. <Link to="/report" className="font-semibold text-teal-700 underline">Report road damage</Link></div>
      )}

      <ul className="space-y-3">
        {reports.map((r) => {
          const s = SYNC[r.status] || SYNC.pending;
          return (
            <li key={r.clientReportId} className="card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-900">{categoryLabel(r.category)}{r.landmark ? ` · ${r.landmark}` : ""}</p>
                  <p className="text-xs text-slate-500">Created {fmtDate(r.createdAt)} · ID {r.clientReportId.slice(0, 8)}…{r.serverId ? ` · Report #${r.serverId}` : ""}</p>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${s.cls}`}>
                  <s.Icon size={14} className={r.status === "syncing" ? "animate-spin" : ""} /> {s.text}
                </span>
              </div>
              {r.description && <p className="mt-2 text-sm text-slate-600">{r.description}</p>}
              {r.status === "synced" && r.server && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <PriorityBadge level={r.server.priority_level} score={r.server.priority_score} />
                  <StatusPill verification={r.server.verification_status} maintenance={r.server.maintenance_status} />
                  <span className="text-xs text-slate-500">Synchronized {fmtDate(r.syncedAt)}</span>
                </div>
              )}
              {r.lastError && r.status !== "synced" && <p className="mt-2 text-sm text-slate-600">{r.lastError} {r.attempts > 0 && `(attempts: ${r.attempts})`}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {(r.status === "pending" || r.status === "failed") && (
                  <button className="btn-secondary" disabled={!online} onClick={() => retryReport(r.clientReportId)}><RefreshCw size={14} /> Retry now</button>
                )}
                {r.status !== "syncing" && (confirmId === r.clientReportId ? (
                  <>
                    <button className="btn-danger" onClick={() => { removeReport(r.clientReportId); setConfirmId(null); }}>Confirm remove from device</button>
                    <button className="btn-secondary" onClick={() => setConfirmId(null)}>Cancel</button>
                  </>
                ) : (
                  <button className="btn-secondary" onClick={() => setConfirmId(r.clientReportId)}><Trash2 size={14} /> {r.status === "synced" ? "Remove from this list" : "Delete unsent report"}</button>
                ))}
              </div>
              {confirmId === r.clientReportId && r.status !== "synced" && <p className="mt-2 text-xs text-critical">This report has NOT been received by the server. Deleting it loses the photo.</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

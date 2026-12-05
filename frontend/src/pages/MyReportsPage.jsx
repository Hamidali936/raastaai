import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, CloudOff, FileText, Loader2, RefreshCw, TriangleAlert, Trash2, Wifi } from "lucide-react";
import { PriorityBadge, StatusPill } from "../components/Badges";
import { CountUp, EASE, Reveal, Stagger, StaggerItem } from "../components/motion";
import useOnlineStatus from "../hooks/useOnlineStatus";
import useReportQueue from "../hooks/useReportQueue";
import { refreshServerStatuses, removeReport, retryReport, syncAll } from "../offline/queue";
import { categoryLabel, fmtDate } from "../services/constants";

const SYNC = {
  pending: { text: "Saved offline", cls: "bg-amber-50 text-amber-800", Icon: CloudOff },
  syncing: { text: "Uploading", cls: "bg-blue-50 text-blue-700", Icon: Loader2 },
  synced: { text: "Synchronized", cls: "bg-emerald-50 text-emerald-700", Icon: CheckCircle2 },
  failed: { text: "Rejected", cls: "bg-red-50 text-red-700", Icon: TriangleAlert },
};

export default function MyReportsPage() {
  const online = useOnlineStatus();
  const { reports, loading } = useReportQueue();
  const [confirmId, setConfirmId] = useState(null);

  useEffect(() => { refreshServerStatuses(); }, [online]);

  const waiting = reports.filter((r) => r.status === "pending" || r.status === "failed").length;
  const synced = reports.filter((r) => r.status === "synced").length;

  return (
    <div className="space-y-5">
      <Reveal className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">On this device</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">My reports</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Reports submitted from this device and their sync status. They stay here until the server confirms receipt.
          </p>
        </div>
        <button className="btn-outline group" disabled={!online || !waiting} onClick={syncAll}>
          <RefreshCw size={16} className="transition-transform duration-300 group-hover:rotate-180" aria-hidden /> Sync now{waiting ? ` (${waiting})` : ""}
        </button>
      </Reveal>

      {reports.length > 0 && (
        <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3" amount={0.3}>
          {[
            { label: "Total on device", value: reports.length, tone: "text-ink" },
            { label: "Waiting to upload", value: waiting, tone: "text-amber-600" },
            { label: "Synchronized", value: synced, tone: "text-emerald-600" },
          ].map((s) => (
            <StaggerItem key={s.label} className="rounded-2xl border border-line bg-surface px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{s.label}</p>
              <p className={`mt-1 text-2xl font-semibold tabular-nums ${s.tone}`}><CountUp value={s.value} /></p>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      {!online && waiting > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
          <CloudOff size={16} className="shrink-0" aria-hidden />
          You are offline. {waiting} report{waiting === 1 ? "" : "s"} will upload automatically when the connection returns.
        </div>
      )}

      {loading && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Loader2 className="animate-spin" size={15} aria-hidden /> Loading…
        </p>
      )}

      {!loading && reports.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-50 text-brand-700">
            <FileText size={22} aria-hidden />
          </span>
          <h2 className="mt-3 text-sm font-semibold text-ink">No reports on this device yet</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-muted">
            When you report a hazard it appears here — online or offline — until the server confirms it.
          </p>
          <Link to="/report" className="btn-primary mt-4">Report road damage</Link>
        </div>
      )}

      <ul className="space-y-3">
        <AnimatePresence initial={false}>
        {reports.map((r) => {
          const s = SYNC[r.status] || SYNC.pending;
          return (
            <motion.li
              key={r.clientReportId}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="rounded-2xl border border-line bg-surface p-4 transition-colors duration-200 hover:border-brand-200 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{categoryLabel(r.category)}{r.landmark ? ` · ${r.landmark}` : ""}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    Created {fmtDate(r.createdAt)} · ID {r.clientReportId.slice(0, 8)}…{r.serverId ? ` · Report #${r.serverId}` : ""}
                  </p>
                </div>
                <span className={`badge ${s.cls}`}>
                  <s.Icon size={13} className={r.status === "syncing" ? "animate-spin" : ""} aria-hidden /> {s.text}
                </span>
              </div>

              {r.description && <p className="mt-2 text-sm leading-6 text-ink-soft">{r.description}</p>}

              {r.status === "synced" && r.server && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
                  <PriorityBadge level={r.server.priority_level} score={r.server.priority_score} />
                  <StatusPill verification={r.server.verification_status} maintenance={r.server.maintenance_status} />
                  <span className="text-xs text-muted">Synchronized {fmtDate(r.syncedAt)}</span>
                </div>
              )}

              {r.lastError && r.status !== "synced" && (
                <p className="mt-2 rounded-lg bg-surface-muted px-3 py-2 text-sm leading-6 text-ink-soft">
                  {r.lastError} {r.attempts > 0 && `(attempts: ${r.attempts})`}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                {(r.status === "pending" || r.status === "failed") && (
                  <button className="btn-outline h-9 min-h-9 px-3 text-xs" disabled={!online} onClick={() => retryReport(r.clientReportId)}>
                    <RefreshCw size={14} aria-hidden /> Retry now
                  </button>
                )}
                {r.status !== "syncing" && (confirmId === r.clientReportId ? (
                  <>
                    <button className="btn-danger h-9 min-h-9 px-3 text-xs" onClick={() => { removeReport(r.clientReportId); setConfirmId(null); }}>
                      Confirm remove from device
                    </button>
                    <button className="btn-ghost h-9 min-h-9 px-3 text-xs" onClick={() => setConfirmId(null)}>Cancel</button>
                  </>
                ) : (
                  <button className="btn-ghost h-9 min-h-9 px-3 text-xs" onClick={() => setConfirmId(r.clientReportId)}>
                    <Trash2 size={14} aria-hidden /> {r.status === "synced" ? "Remove from this list" : "Delete unsent report"}
                  </button>
                ))}
              </div>

              {confirmId === r.clientReportId && r.status !== "synced" && (
                <p className="mt-2 text-xs font-medium text-red-600">
                  This report has NOT been received by the server. Deleting it loses the photo.
                </p>
              )}
              {confirmId === r.clientReportId && r.status === "synced" && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted">
                  <Wifi size={12} aria-hidden /> The server already has this report; removing only clears local history.
                </p>
              )}
            </motion.li>
          );
        })}
        </AnimatePresence>
      </ul>
    </div>
  );
}

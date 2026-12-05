import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, X } from "lucide-react";
import { PriorityBadge, SampleTag, StatusPill } from "../Badges";
import { EASE } from "../motion";
import { errorMessage, getLogs, getReport, unlinkDuplicate, updateReport } from "../../services/api";
import { AI_STATUS_LABELS, MAINTENANCE_LABELS, fmtDate } from "../../services/constants";

function Panel({ title, children, tone = "" }) {
  return (
    <div className={`rounded-xl border p-4 ${tone || "border-line"}`}>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

export default function IncidentDrawer({ id, onClose, onChanged }) {
  const [inc, setInc] = useState(null);
  const [logs, setLogs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [reason, setReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [maint, setMaint] = useState({ status: "assigned", assignee: "", notes: "" });
  const [factors, setFactors] = useState({ ped: "", road: "" });

  const load = useCallback(async () => {
    const [d, l] = await Promise.all([getReport(id), getLogs({ incident_id: id, page_size: 50 })]);
    setInc(d);
    setLogs(l.items);
    setMaint((m) => ({ ...m, assignee: d.assigned_to || "", status: d.maintenance_status === "unassigned" ? "assigned" : d.maintenance_status }));
    setFactors({ ped: d.pedestrian_exposure_override ?? "", road: d.road_importance_override ?? "" });
  }, [id]);

  useEffect(() => { setInc(null); load().catch((e) => setMsg({ type: "error", text: errorMessage(e) })); }, [load]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function act(body, okText) {
    setBusy(true);
    setMsg({ type: "", text: "" });
    try {
      const d = await updateReport(id, body);
      setInc(d);
      await load();
      onChanged?.();
      setMsg({ type: "ok", text: okText });
      setRejecting(false);
      setReason("");
    } catch (e) {
      setMsg({ type: "error", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  async function notDuplicate() {
    if (!window.confirm("Mark this report as NOT a duplicate? Both reports are kept.")) return;
    setBusy(true);
    try {
      await unlinkDuplicate(inc.group_id, inc.id);
      await load();
      onChanged?.();
      setMsg({ type: "ok", text: "Report unlinked from the duplicate group." });
    } catch (e) {
      setMsg({ type: "error", text: errorMessage(e) });
    } finally { setBusy(false); }
  }

  const verified = inc?.verification_status === "verified";
  const num = (v) => (v === "" ? null : Number(v));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[1000] flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Incident ${id} details`}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ x: 56, opacity: 0.6 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="flex h-full w-full max-w-xl flex-col border-l border-line bg-surface shadow-drawer"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">Incident detail</p>
            <h2 className="text-lg font-semibold tracking-tight text-ink">#{id}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="btn-ghost size-9 min-h-9 p-0">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {!inc ? (
            <p className="flex items-center gap-2 text-sm text-muted"><Loader2 className="animate-spin" size={16} aria-hidden /> Loading…</p>
          ) : (
            <div className="space-y-4 text-sm">
              {msg.text && (
                <p className={`rounded-xl p-3 ${msg.type === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`} role="status">
                  {msg.text}
                </p>
              )}

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-ink">{inc.category_label}</span>
                  <PriorityBadge level={inc.priority_level} score={inc.priority_score} />
                  <StatusPill verification={inc.verification_status} maintenance={inc.maintenance_status} />
                  {inc.is_demo && <SampleTag />}
                </div>
                <dl className="space-y-2 rounded-xl bg-surface-muted p-3">
                  <div><dt className="text-xs font-medium uppercase tracking-wide text-muted">Location</dt><dd className="mt-0.5 text-ink-soft">{inc.landmark || "-"}{inc.latitude !== null && ` (${inc.latitude.toFixed(5)}, ${inc.longitude.toFixed(5)})`}</dd></div>
                  <div><dt className="text-xs font-medium uppercase tracking-wide text-muted">Description</dt><dd className="mt-0.5 text-ink-soft">{inc.description || "-"}</dd></div>
                  <div><dt className="text-xs font-medium uppercase tracking-wide text-muted">Contact</dt><dd className="mt-0.5 text-ink-soft">{inc.contact_info || "-"}</dd></div>
                  <div className="flex flex-wrap gap-x-4 text-xs text-muted">
                    <span>Submitted {fmtDate(inc.created_at)}</span>
                    <span>AI: {AI_STATUS_LABELS[inc.ai_status] || inc.ai_status}</span>
                  </div>
                </dl>
                {inc.rejection_reason && <p className="rounded-lg bg-red-50 p-2.5 text-red-700"><b>Rejection reason:</b> {inc.rejection_reason}</p>}
                {inc.assigned_to && <p className="text-ink-soft"><b className="text-ink">Assigned to:</b> {inc.assigned_to}</p>}
              </div>

              {(inc.image_url || inc.annotated_image_url) && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {inc.image_url && (
                    <figure>
                      <img src={inc.image_url} alt="Submitted road damage" className="w-full rounded-xl border border-line" />
                      <figcaption className="mt-1 text-xs text-muted">Submitted photo</figcaption>
                    </figure>
                  )}
                  {inc.annotated_image_url && (
                    <figure>
                      <img src={inc.annotated_image_url} alt="AI annotated" className="w-full rounded-xl border border-line" />
                      <figcaption className="mt-1 text-xs text-muted">AI annotated (real model)</figcaption>
                    </figure>
                  )}
                </div>
              )}

              {inc.detections.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-ink">AI detections</h3>
                  <ul className="mt-1.5 space-y-1 text-ink-soft">
                    {inc.detections.map((d, i) => (
                      <li key={i}>
                        {d.detected_class} {d.label} · {(d.confidence * 100).toFixed(1)}%{" "}
                        <span className="text-xs text-muted">({d.model_version})</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {inc.priority_breakdown && (
                <div>
                  <h3 className="text-sm font-semibold text-ink">Why this priority?</h3>
                  <ul className="mt-2 space-y-2.5">
                    {inc.priority_breakdown.contributions.map((c) => (
                      <li key={c.factor}>
                        <div className="flex justify-between text-xs text-ink-soft">
                          <span>{c.label} <span className="text-muted">({c.value}/100 × {Math.round(c.weight * 100)}%)</span></span>
                          <b className="tabular-nums">{c.points} pts</b>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                          <motion.div
                            className="h-1.5 rounded-full bg-brand-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, c.value)}%` }}
                            transition={{ duration: 0.7, ease: EASE }}
                          />
                        </div>
                        <p className="mt-0.5 text-[11px] leading-5 text-muted">{c.explanation}</p>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[11px] leading-5 text-muted">{inc.priority_breakdown.disclaimer}</p>
                </div>
              )}

              <Panel title="Override priority factors (admin judgement)">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="ov-ped">Pedestrian exposure (0–100)</label>
                    <input id="ov-ped" type="number" min="0" max="100" className="input" value={factors.ped} onChange={(e) => setFactors({ ...factors, ped: e.target.value })} placeholder="auto" />
                  </div>
                  <div>
                    <label className="label" htmlFor="ov-road">Road importance (0–100)</label>
                    <input id="ov-road" type="number" min="0" max="100" className="input" value={factors.road} onChange={(e) => setFactors({ ...factors, road: e.target.value })} placeholder="auto" />
                  </div>
                </div>
                <button className="btn-outline mt-3" disabled={busy} onClick={() => act({ pedestrian_exposure: num(factors.ped), road_importance: num(factors.road) }, "Priority factors updated.")}>
                  Save overrides
                </button>
              </Panel>

              {inc.duplicates.length > 0 && (
                <Panel title={`Potential duplicates (${inc.group_size} reports in group)`} tone="border-amber-200 bg-amber-50">
                  <ul className="space-y-1 text-ink-soft">
                    {inc.duplicates.map((d) => (
                      <li key={d.incident_id}>
                        #{d.incident_id} · {d.distance_m !== null ? `${d.distance_m} m away` : "distance unknown"} · text
                        similarity {Math.round(d.description_similarity * 100)}% · {d.verification_status}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1.5 text-xs leading-5 text-muted">Reports are linked, never deleted. Linked reports raise the group's priority.</p>
                  <button className="btn-outline mt-2 h-8 min-h-8 px-3 text-xs" disabled={busy} onClick={() => notDuplicate()}>
                    This is NOT a duplicate
                  </button>
                </Panel>
              )}

              <Panel title="Verification">
                <div className="flex flex-wrap gap-2">
                  <button className="btn-primary h-9 min-h-9 px-3 text-xs" disabled={busy || inc.verification_status === "verified"} onClick={() => act({ verification_status: "verified" }, "Report verified.")}>
                    Verify report
                  </button>
                  <button className="btn-outline h-9 min-h-9 px-3 text-xs" disabled={busy || inc.verification_status === "rejected"} onClick={() => setRejecting(true)}>
                    Reject…
                  </button>
                  {inc.verification_status !== "pending" && (
                    <button className="btn-outline h-9 min-h-9 px-3 text-xs" disabled={busy || inc.maintenance_status !== "unassigned"} onClick={() => act({ verification_status: "pending" }, "Moved back to pending.")}>
                      Back to pending
                    </button>
                  )}
                </div>
                {rejecting && (
                  <div className="mt-3 space-y-2">
                    <label className="label" htmlFor="reason">Reason for rejection (required)</label>
                    <input id="reason" className="input" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
                    <button className="btn-danger h-9 min-h-9 px-3 text-xs" disabled={busy || !reason.trim()} onClick={() => act({ verification_status: "rejected", rejection_reason: reason }, "Report rejected.")}>
                      Confirm rejection
                    </button>
                  </div>
                )}
              </Panel>

              <Panel title="Maintenance">
                {!verified && <p className="mb-2 text-xs leading-5 text-muted">Verify the report before assigning maintenance.</p>}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="m-status">Repair status</label>
                    <select id="m-status" className="input" disabled={!verified} value={maint.status} onChange={(e) => setMaint({ ...maint, status: e.target.value })}>
                      {Object.entries(MAINTENANCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="m-who">Assigned to</label>
                    <input id="m-who" className="input" disabled={!verified} maxLength={120} value={maint.assignee} onChange={(e) => setMaint({ ...maint, assignee: e.target.value })} placeholder="Team or contractor" />
                  </div>
                </div>
                <label className="label mt-2" htmlFor="m-notes">Repair update / notes</label>
                <textarea id="m-notes" rows={2} className="input" disabled={!verified} maxLength={1000} value={maint.notes} onChange={(e) => setMaint({ ...maint, notes: e.target.value })} />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn-primary h-9 min-h-9 px-3 text-xs" disabled={busy || !verified} onClick={() => act({ maintenance_status: maint.status, assigned_to: maint.assignee, notes: maint.notes }, "Maintenance updated.")}>
                    Save update
                  </button>
                  <button className="btn-outline h-9 min-h-9 px-3 text-xs" disabled={busy || !verified || inc.maintenance_status === "resolved"} onClick={() => act({ maintenance_status: "resolved", notes: maint.notes }, "Incident marked resolved.")}>
                    Mark resolved
                  </button>
                </div>
              </Panel>

              <div>
                <h3 className="text-sm font-semibold text-ink">History</h3>
                {logs.length === 0 ? (
                  <p className="mt-1.5 text-muted">No changes recorded.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {logs.map((l) => (
                      <li key={l.id} className="border-l-2 border-brand-500 pl-3 text-ink-soft">
                        <span className="text-xs text-muted">{fmtDate(l.created_at)} · {l.admin_name || "system"}</span>
                        <p>{l.previous_status} → {l.new_status}{l.notes ? ` · ${l.notes}` : ""}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

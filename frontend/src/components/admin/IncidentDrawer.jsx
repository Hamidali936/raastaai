import { useCallback, useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { PriorityBadge, SampleTag, StatusPill } from "../Badges";
import { errorMessage, getLogs, getReport, unlinkDuplicate, updateReport } from "../../services/api";
import { AI_STATUS_LABELS, MAINTENANCE_LABELS, fmtDate } from "../../services/constants";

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
    <div className="fixed inset-0 z-[1000] flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label="Incident details">
      <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-bold text-navy-900">Incident #{id}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 hover:bg-slate-100"><X /></button>
        </div>
        {!inc ? <p className="mt-6 flex items-center gap-2 text-sm text-slate-500"><Loader2 className="animate-spin" size={16} /> Loading…</p> : (
          <div className="mt-3 space-y-5 text-sm">
            {msg.text && <p className={`rounded-lg p-3 ${msg.type === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`} role="status">{msg.text}</p>}

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold">{inc.category_label}</span>
                <PriorityBadge level={inc.priority_level} score={inc.priority_score} />
                <StatusPill verification={inc.verification_status} maintenance={inc.maintenance_status} />
                {inc.is_demo && <SampleTag />}
              </div>
              <p><b>Location:</b> {inc.landmark || "-"}{inc.latitude !== null && ` (${inc.latitude.toFixed(5)}, ${inc.longitude.toFixed(5)})`}</p>
              <p><b>Description:</b> {inc.description || "-"}</p>
              <p><b>Contact:</b> {inc.contact_info || "-"}</p>
              <p><b>Submitted:</b> {fmtDate(inc.created_at)} · <b>AI:</b> {AI_STATUS_LABELS[inc.ai_status] || inc.ai_status}</p>
              {inc.rejection_reason && <p className="text-red-700"><b>Rejection reason:</b> {inc.rejection_reason}</p>}
              {inc.assigned_to && <p><b>Assigned to:</b> {inc.assigned_to}</p>}
            </div>

            {(inc.image_url || inc.annotated_image_url) && (
              <div className="grid gap-2 sm:grid-cols-2">
                {inc.image_url && <figure><img src={inc.image_url} alt="Submitted road damage" className="w-full rounded" /><figcaption className="text-xs text-slate-500">Submitted photo</figcaption></figure>}
                {inc.annotated_image_url && <figure><img src={inc.annotated_image_url} alt="AI annotated" className="w-full rounded" /><figcaption className="text-xs text-slate-500">AI annotated (real model)</figcaption></figure>}
              </div>
            )}

            {inc.detections.length > 0 && (
              <div><h3 className="font-semibold">AI detections</h3>
                <ul className="mt-1 space-y-1">{inc.detections.map((d, i) => <li key={i}>{d.detected_class} {d.label} · {(d.confidence * 100).toFixed(1)}% <span className="text-xs text-slate-400">({d.model_version})</span></li>)}</ul></div>
            )}

            {inc.priority_breakdown && (
              <div>
                <h3 className="font-semibold">Why this priority?</h3>
                <ul className="mt-2 space-y-2">
                  {inc.priority_breakdown.contributions.map((c) => (
                    <li key={c.factor}>
                      <div className="flex justify-between text-xs"><span>{c.label} ({c.value}/100 × {Math.round(c.weight * 100)}%)</span><b>{c.points} pts</b></div>
                      <div className="mt-0.5 h-2 rounded bg-slate-100"><div className="h-2 rounded bg-teal-500" style={{ width: `${Math.min(100, c.value)}%` }} /></div>
                      <p className="text-[11px] text-slate-500">{c.explanation}</p>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-slate-500">{inc.priority_breakdown.disclaimer}</p>
              </div>
            )}

            <div className="rounded-lg border p-3">
              <h3 className="font-semibold">Override priority factors (admin judgement)</h3>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div><label className="label" htmlFor="ov-ped">Pedestrian exposure (0-100)</label><input id="ov-ped" type="number" min="0" max="100" className="input" value={factors.ped} onChange={(e) => setFactors({ ...factors, ped: e.target.value })} placeholder="auto" /></div>
                <div><label className="label" htmlFor="ov-road">Road importance (0-100)</label><input id="ov-road" type="number" min="0" max="100" className="input" value={factors.road} onChange={(e) => setFactors({ ...factors, road: e.target.value })} placeholder="auto" /></div>
              </div>
              <button className="btn-secondary mt-2" disabled={busy} onClick={() => act({ pedestrian_exposure: num(factors.ped), road_importance: num(factors.road) }, "Priority factors updated.")}>Save overrides</button>
            </div>

            {inc.duplicates.length > 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
                <h3 className="font-semibold">Potential duplicates ({inc.group_size} reports in group)</h3>
                <ul className="mt-1 space-y-1">{inc.duplicates.map((d) => (
                  <li key={d.incident_id}>#{d.incident_id} · {d.distance_m !== null ? `${d.distance_m} m away` : "distance unknown"} · text similarity {Math.round(d.description_similarity * 100)}% · {d.verification_status}</li>
                ))}</ul>
                <p className="mt-1 text-xs text-slate-600">Reports are linked, never deleted. Linked reports raise the group's priority.</p>
                <button className="btn-secondary mt-2" disabled={busy} onClick={() => notDuplicate()}>This is NOT a duplicate</button>
              </div>
            )}

            <div className="rounded-lg border p-3">
              <h3 className="font-semibold">Verification</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn-primary" disabled={busy || inc.verification_status === "verified"} onClick={() => act({ verification_status: "verified" }, "Report verified.")}>Verify report</button>
                <button className="btn-secondary" disabled={busy || inc.verification_status === "rejected"} onClick={() => setRejecting(true)}>Reject…</button>
                {inc.verification_status !== "pending" && <button className="btn-secondary" disabled={busy || inc.maintenance_status !== "unassigned"} onClick={() => act({ verification_status: "pending" }, "Moved back to pending.")}>Back to pending</button>}
              </div>
              {rejecting && (
                <div className="mt-3 space-y-2">
                  <label className="label" htmlFor="reason">Reason for rejection (required)</label>
                  <input id="reason" className="input" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
                  <button className="btn-danger" disabled={busy || !reason.trim()} onClick={() => act({ verification_status: "rejected", rejection_reason: reason }, "Report rejected.")}>Confirm rejection</button>
                </div>
              )}
            </div>

            <div className="rounded-lg border p-3">
              <h3 className="font-semibold">Maintenance</h3>
              {!verified && <p className="mt-1 text-xs text-slate-500">Verify the report before assigning maintenance.</p>}
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div><label className="label" htmlFor="m-status">Repair status</label>
                  <select id="m-status" className="input" disabled={!verified} value={maint.status} onChange={(e) => setMaint({ ...maint, status: e.target.value })}>
                    {Object.entries(MAINTENANCE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                <div><label className="label" htmlFor="m-who">Assigned to</label><input id="m-who" className="input" disabled={!verified} maxLength={120} value={maint.assignee} onChange={(e) => setMaint({ ...maint, assignee: e.target.value })} placeholder="Team or contractor" /></div>
              </div>
              <label className="label mt-2" htmlFor="m-notes">Repair update / notes</label>
              <textarea id="m-notes" rows={2} className="input" disabled={!verified} maxLength={1000} value={maint.notes} onChange={(e) => setMaint({ ...maint, notes: e.target.value })} />
              <div className="mt-2 flex flex-wrap gap-2">
                <button className="btn-primary" disabled={busy || !verified} onClick={() => act({ maintenance_status: maint.status, assigned_to: maint.assignee, notes: maint.notes }, "Maintenance updated.")}>Save maintenance update</button>
                <button className="btn-secondary" disabled={busy || !verified || inc.maintenance_status === "resolved"} onClick={() => act({ maintenance_status: "resolved", notes: maint.notes }, "Incident marked resolved.")}>Mark resolved</button>
              </div>
            </div>

            <div>
              <h3 className="font-semibold">History</h3>
              {logs.length === 0 ? <p className="text-slate-500">No changes recorded.</p> : (
                <ul className="mt-1 space-y-1">{logs.map((l) => (
                  <li key={l.id} className="border-l-2 border-teal-500 pl-2"><span className="text-xs text-slate-500">{fmtDate(l.created_at)} · {l.admin_name || "system"}</span><br />{l.previous_status} → {l.new_status}{l.notes ? ` · ${l.notes}` : ""}</li>
                ))}</ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

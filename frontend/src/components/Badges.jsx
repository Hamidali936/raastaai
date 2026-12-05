import { PRIORITY_COLORS, RESOLVED_COLOR, MAINTENANCE_LABELS, VERIFICATION_LABELS } from "../services/constants";

export function PriorityBadge({ level, score }) {
  const color = PRIORITY_COLORS[level] || "#64748b";
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ background: color }}>
      {level}{score !== undefined && score !== null ? ` · ${score}` : ""}
    </span>
  );
}

export function StatusPill({ verification, maintenance }) {
  let text = VERIFICATION_LABELS[verification] || verification;
  let cls = "bg-slate-100 text-slate-700";
  if (verification === "rejected") cls = "bg-red-100 text-red-700";
  else if (maintenance === "resolved") { text = "Resolved"; cls = "bg-green-100 text-green-700"; }
  else if (maintenance && maintenance !== "unassigned") { text = MAINTENANCE_LABELS[maintenance]; cls = "bg-blue-100 text-blue-700"; }
  else if (verification === "verified") cls = "bg-teal-100 text-teal-700";
  else if (verification === "pending") cls = "bg-amber-100 text-amber-700";
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{text}</span>;
}

export const SampleTag = () => (
  <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
    Sample data
  </span>
);

export function ModeBadge({ mode, real }) {
  if (mode === "model" && real)
    return <span className="rounded-full bg-teal-600 px-3 py-1 text-xs font-semibold text-white">Real model prediction</span>;
  return <span className="rounded-full bg-warn px-3 py-1 text-xs font-semibold text-white">DEMO MODE · not a real prediction</span>;
}

export { RESOLVED_COLOR };

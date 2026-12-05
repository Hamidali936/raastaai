import { CheckCircle2, Clock, CircleDot, ShieldAlert, ShieldCheck, TriangleAlert, Wrench } from "lucide-react";
import {
  PRIORITY_COLORS,
  RESOLVED_COLOR,
  MAINTENANCE_LABELS,
  VERIFICATION_LABELS,
} from "../services/constants";

const PRIORITY_STYLES = {
  Critical: { cls: "bg-red-50 text-red-700", dot: "bg-red-600" },
  High: { cls: "bg-orange-50 text-orange-700", dot: "bg-orange-500" },
  Medium: { cls: "bg-amber-50 text-amber-800", dot: "bg-amber-500" },
  Low: { cls: "bg-brand-50 text-brand-800", dot: "bg-brand-600" },
};

export function PriorityBadge({ level, score }) {
  const style = PRIORITY_STYLES[level] || { cls: "bg-slate-100 text-slate-600", dot: "bg-slate-400" };
  return (
    <span className={`badge ${style.cls}`} title={PRIORITY_COLORS[level] ? `Priority score ${score ?? "—"}` : undefined}>
      <span className={`size-1.5 rounded-full ${style.dot}`} aria-hidden />
      {level}
      {score !== undefined && score !== null ? <span className="opacity-60">·</span> : null}
      {score !== undefined && score !== null ? <span className="tabular-nums">{score}</span> : null}
    </span>
  );
}

export function StatusPill({ verification, maintenance }) {
  if (maintenance === "resolved") {
    return (
      <span className="badge bg-emerald-50 text-emerald-700">
        <CheckCircle2 size={13} aria-hidden /> Resolved
      </span>
    );
  }
  if (maintenance === "in_progress" || maintenance === "assigned") {
    return (
      <span className="badge bg-blue-50 text-blue-700">
        <Wrench size={13} aria-hidden /> {MAINTENANCE_LABELS[maintenance]}
      </span>
    );
  }
  if (verification === "rejected") {
    return (
      <span className="badge bg-red-50 text-red-700">
        <ShieldAlert size={13} aria-hidden /> {VERIFICATION_LABELS.rejected}
      </span>
    );
  }
  if (verification === "verified") {
    return (
      <span className="badge bg-brand-50 text-brand-800">
        <ShieldCheck size={13} aria-hidden /> {VERIFICATION_LABELS.verified}
      </span>
    );
  }
  return (
    <span className="badge bg-amber-50 text-amber-800">
      <Clock size={13} aria-hidden /> {VERIFICATION_LABELS.pending || "Pending review"}
    </span>
  );
}

export const SampleTag = () => (
  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
    <CircleDot size={9} aria-hidden />
    Sample data
  </span>
);

export function ModeBadge({ mode, real }) {
  if (mode === "model" && real)
    return (
      <span className="badge bg-brand-50 text-brand-800">
        <ShieldCheck size={13} aria-hidden /> Real model prediction
      </span>
    );
  return (
    <span className="badge bg-amber-50 text-amber-800">
      <TriangleAlert size={13} aria-hidden /> Demo mode · not a real prediction
    </span>
  );
}

export { RESOLVED_COLOR };

export const CATEGORIES = [
  { code: "D00", label: "Longitudinal Crack" },
  { code: "D10", label: "Transverse Crack" },
  { code: "D20", label: "Alligator Crack" },
  { code: "D40", label: "Pothole" },
  { code: "OTHER", label: "Other / Not sure" },
];
export const categoryLabel = (code) => CATEGORIES.find((c) => c.code === code)?.label || code;

export const PRIORITY_COLORS = {
  Critical: "#dc2626",
  High: "#f97316",
  Medium: "#eab308",
  Low: "#14b8a6",
};
export const RESOLVED_COLOR = "#16a34a";

export const MAINTENANCE_LABELS = {
  unassigned: "Unassigned",
  assigned: "Assigned",
  in_progress: "In progress",
  resolved: "Resolved",
};
export const VERIFICATION_LABELS = { pending: "Pending review", verified: "Verified", rejected: "Rejected" };

export const AI_STATUS_LABELS = {
  model_detected: "AI model: damage detected",
  model_no_damage: "AI model: no damage detected",
  skipped_demo_mode: "AI not run (demo mode, no trained model)",
  not_run_sample: "Sample data (no photo)",
  not_run: "AI not run",
  failed: "AI analysis failed",
};

export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "-";

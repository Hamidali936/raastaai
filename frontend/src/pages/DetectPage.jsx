import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ImagePlus, Loader2, ScanSearch, ShieldCheck, Sparkles, TriangleAlert, Trash2 } from "lucide-react";
import { ModeBadge } from "../components/Badges";
import { EASE, Reveal, Stagger, StaggerItem } from "../components/motion";
import { compressImage } from "../offline/image";
import { detectImage, errorMessage } from "../services/api";

export default function DetectPage() {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function choose(e) {
    const f = e.target.files?.[0] || null;
    setResult(null);
    setError("");
    if (f && !["image/jpeg", "image/png"].includes(f.type)) {
      setFile(null);
      return setError("Only JPG, JPEG and PNG images are accepted.");
    }
    setFile(f);
  }

  async function run() {
    setBusy(true);
    setError("");
    try {
      const img = await compressImage(file, 1600, 0.85);
      setResult(await detectImage(img.blob, img.name));
    } catch (e) {
      setError(errorMessage(e, "Detection failed."));
    } finally {
      setBusy(false);
    }
  }

  const demo = result && !result.is_real_prediction;

  return (
    <div className="space-y-5">
      <Reveal>
        <p className="eyebrow">AI studio</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Detect road damage</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Upload a road photo to see detected damage regions. Supported classes: D00, D10, D20 (cracks) and D40 (pothole).
        </p>
      </Reveal>

      <Stagger className="grid grid-cols-1 gap-5 lg:grid-cols-2" amount={0.1}>
        {/* upload */}
        <StaggerItem className="group rounded-2xl border border-line bg-surface p-5 transition-colors duration-200 hover:border-brand-200 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">1. Add a clear photo</h2>
          <p className="mt-1 text-xs leading-5 text-muted">Daylight, close to the damage, and in focus gives the best result.</p>

          <label
            htmlFor="det-file"
            className="group/upload mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-surface-muted px-4 py-8 text-center transition-colors hover:border-brand-500 hover:bg-brand-50/40 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/15"
          >
            {preview ? (
              <motion.img
                src={preview}
                alt="Selected upload preview"
                className="max-h-72 w-auto rounded-lg object-contain"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, ease: EASE }}
              />
            ) : (
              <>
                <span className="grid size-11 place-items-center rounded-full bg-surface text-muted ring-1 ring-line transition-transform duration-200 group-hover/upload:scale-110">
                  <ImagePlus size={20} aria-hidden />
                </span>
                <span className="text-sm font-medium text-ink">Tap to choose a photo</span>
                <span className="text-xs text-muted">JPG or PNG</span>
              </>
            )}
          </label>
          <input id="det-file" type="file" accept="image/jpeg,image/png" onChange={choose} className="sr-only" />

          {file && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span className="truncate">{file.name}</span>
              <button type="button" className="btn-ghost h-8 min-h-8 px-2 text-xs" onClick={() => { setFile(null); setResult(null); }}>
                <Trash2 size={13} aria-hidden /> Remove
              </button>
            </div>
          )}

          <button className="btn-primary mt-4 h-11 min-h-11 w-full" disabled={!file || busy} onClick={run}>
            {busy ? <><Loader2 className="animate-spin" size={16} aria-hidden /> Analysing…</> : <><ScanSearch size={16} aria-hidden /> Detect road damage</>}
          </button>
          {error && <p className="field-error" role="alert">{error}</p>}

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-surface-muted p-3 text-xs leading-5 text-muted">
            <Sparkles className="mt-0.5 shrink-0 text-brand-600" size={14} aria-hidden />
            <p>Photos are compressed in the browser before upload. Analysis runs on the server; no special hardware is needed.</p>
          </div>
        </StaggerItem>

        {/* result */}
        <StaggerItem className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink">2. Review the result</h2>

          <AnimatePresence mode="wait" initial={false}>
            {!result ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: EASE }}
                className="mt-4 rounded-xl border border-dashed border-line-strong bg-surface-muted px-4 py-10 text-center"
              >
                <motion.span
                  className="mx-auto grid size-11 place-items-center rounded-full bg-surface text-muted ring-1 ring-line"
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
                >
                  <ScanSearch size={20} aria-hidden />
                </motion.span>
                <p className="mt-2 text-sm font-medium text-ink">No result yet</p>
                <p className="mt-1 text-xs leading-5 text-muted">Run detection to see labelled regions and confidence scores here.</p>
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35, ease: EASE }}
                className="mt-4 space-y-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <ModeBadge mode={result.mode} real={result.is_real_prediction} />
                  <span className="text-xs text-muted">Model: {result.model_version}</span>
                </div>

                {demo ? (
                  <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
                    <TriangleAlert className="mt-0.5 shrink-0 text-amber-600" size={18} aria-hidden />
                    <p className="leading-6">{result.message}</p>
                  </div>
                ) : (
                  <p className="flex items-start gap-2 text-sm leading-6 text-ink-soft">
                    <ShieldCheck className="mt-0.5 shrink-0 text-brand-600" size={16} aria-hidden />
                    {result.message}
                  </p>
                )}

                {result.annotated_image_url && (
                  <motion.img
                    src={result.annotated_image_url}
                    alt="Annotated detection result"
                    className="w-full rounded-xl border border-line"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, ease: EASE }}
                  />
                )}

                {result.detections.length > 0 ? (
                  <div className="overflow-x-auto rounded-xl border border-line">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-surface-muted text-xs uppercase tracking-wide text-muted">
                        <tr>
                          <th className="px-3 py-2 font-medium">Class</th>
                          <th className="px-3 py-2 font-medium">Category</th>
                          <th className="px-3 py-2 font-medium">Confidence</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.detections.map((d, i) => (
                          <motion.tr
                            key={i}
                            className="border-t border-line"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: i * 0.06, ease: EASE }}
                          >
                            <td className="px-3 py-2 font-mono text-xs">{d.detected_class}</td>
                            <td className="px-3 py-2">{d.label}</td>
                            <td className="px-3 py-2 tabular-nums">
                              {d.confidence === null ? <span className="text-muted">n/a (demo)</span> : `${(d.confidence * 100).toFixed(1)}%`}
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                    No road damage detected in this image.
                  </p>
                )}

                <p className="border-t border-line pt-3 text-xs leading-5 text-muted">{result.disclaimer}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </StaggerItem>
      </Stagger>
    </div>
  );
}

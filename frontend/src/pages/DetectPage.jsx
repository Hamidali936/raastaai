import { useEffect, useMemo, useState } from "react";
import { Loader2, ScanSearch, TriangleAlert } from "lucide-react";
import { ModeBadge } from "../components/Badges";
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
      <div>
        <h1 className="text-2xl font-bold text-navy-900">AI Detection Studio</h1>
        <p className="mt-1 text-sm text-slate-600">Upload a road photo to see detected damage regions. Supported classes: D00, D10, D20 (cracks) and D40 (pothole).</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card space-y-4">
          <label className="label" htmlFor="det-file">Road photograph (JPG or PNG)</label>
          <input id="det-file" type="file" accept="image/jpeg,image/png" onChange={choose} className="input" />
          {preview && <img src={preview} alt="Selected upload preview" className="max-h-80 w-full rounded object-contain" />}
          <button className="btn-primary" disabled={!file || busy} onClick={run}>
            {busy ? <><Loader2 className="animate-spin" size={16} /> Analysing…</> : <><ScanSearch size={16} /> Detect road damage</>}
          </button>
          {error && <p className="text-sm text-critical" role="alert">{error}</p>}
        </div>

        <div className="card space-y-4">
          <h2 className="font-semibold text-navy-900">Result</h2>
          {!result && <p className="text-sm text-slate-500">Results appear here after you run detection.</p>}
          {result && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <ModeBadge mode={result.mode} real={result.is_real_prediction} />
                <span className="text-xs text-slate-500">Model: {result.model_version}</span>
              </div>
              {demo && (
                <div className="flex gap-2 rounded-lg border border-orange-300 bg-orange-50 p-3 text-sm text-orange-900" role="alert">
                  <TriangleAlert className="shrink-0" size={18} />
                  <p>{result.message}</p>
                </div>
              )}
              {!demo && <p className="text-sm text-slate-700">{result.message}</p>}
              {result.annotated_image_url && (
                <img src={result.annotated_image_url} alt="Annotated detection result" className="w-full rounded" />
              )}
              {result.detections.length > 0 ? (
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-slate-500"><tr><th className="py-1">Class</th><th>Category</th><th>Confidence</th></tr></thead>
                  <tbody>
                    {result.detections.map((d, i) => (
                      <tr key={i} className="border-t">
                        <td className="py-1.5 font-mono">{d.detected_class}</td>
                        <td>{d.label}</td>
                        <td>{d.confidence === null ? <span className="text-slate-400">n/a (demo)</span> : `${(d.confidence * 100).toFixed(1)}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">No road damage detected in this image.</p>
              )}
              <p className="text-xs text-slate-500">{result.disclaimer}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

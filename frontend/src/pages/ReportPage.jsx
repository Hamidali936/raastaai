import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, CloudOff, Crosshair, ImagePlus, Loader2, MapPin } from "lucide-react";
import useOnlineStatus from "../hooks/useOnlineStatus";
import { compressImage, formatBytes } from "../offline/image";
import { getLocalReport, saveReport, syncAll } from "../offline/queue";
import { CATEGORIES } from "../services/constants";

const LocationPicker = lazy(() => import("../components/LocationPicker"));
const ALLOWED = ["image/jpeg", "image/png"];
const empty = { category: "", description: "", latitude: "", longitude: "", landmark: "", contactInfo: "" };

export default function ReportPage() {
  const online = useOnlineStatus();
  const [file, setFile] = useState(null);
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [gpsMsg, setGpsMsg] = useState("");
  const [showMap, setShowMap] = useState(false);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function validate() {
    const e = {};
    if (!file) e.file = "Please choose a photograph.";
    else if (!ALLOWED.includes(file.type)) e.file = "Only JPG, JPEG and PNG photos are accepted.";
    else if (file.size > 25 * 1024 * 1024) e.file = "Photo is too large (max 25 MB before compression).";
    if (!form.category) e.category = "Select a damage category.";
    if (form.description.length > 1000) e.description = "Description must be 1000 characters or fewer.";
    const lat = form.latitude.trim(), lon = form.longitude.trim();
    if ((lat === "") !== (lon === "")) e.location = "Enter both latitude and longitude, or leave both empty.";
    else if (lat !== "") {
      const a = Number(lat), b = Number(lon);
      if (!Number.isFinite(a) || a < -90 || a > 90) e.location = "Latitude must be between -90 and 90.";
      else if (!Number.isFinite(b) || b < -180 || b > 180) e.location = "Longitude must be between -180 and 180.";
    } else if (!form.landmark.trim()) e.location = "Provide GPS coordinates or a nearby landmark.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function useGps() {
    if (!navigator.geolocation) return setGpsMsg("GPS is not available on this device. Type a landmark instead.");
    setGpsMsg("Getting location…");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setForm((f) => ({ ...f, latitude: p.coords.latitude.toFixed(6), longitude: p.coords.longitude.toFixed(6) }));
        setGpsMsg(`Location set (accuracy about ${Math.round(p.coords.accuracy)} m).`);
      },
      () => setGpsMsg("Could not get GPS. Enter a landmark or tap the map instead."),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    );
  }

  async function submit(ev) {
    ev.preventDefault();
    setResult(null);
    if (!validate()) return;
    setBusy(true);
    try {
      const img = await compressImage(file);
      const rec = await saveReport({
        blob: img.blob, name: img.name, type: img.type,
        category: form.category,
        description: form.description.trim(),
        latitude: form.latitude.trim() === "" ? null : Number(form.latitude),
        longitude: form.longitude.trim() === "" ? null : Number(form.longitude),
        landmark: form.landmark.trim(),
        contactInfo: form.contactInfo.trim(),
      });
      let final = rec;
      if (navigator.onLine) {
        await syncAll();
        final = (await getLocalReport(rec.clientReportId)) || rec;
      }
      setResult({ rec: final, img });
      setFile(null);
      setForm(empty);
      setGpsMsg("");
    } catch (err) {
      setErrors({ submit: "Could not save the report on this device. Free up storage and try again." });
      console.error(err);
    } finally {
      setBusy(false);
    }
  }

  // Empty text fields must not become (0, 0): that would point the map at the
  // Gulf of Guinea. NaN tells LocationPicker "no valid position yet".
  const toCoord = (value) => (String(value).trim() === "" ? NaN : Number(value));
  const lat = toCoord(form.latitude), lon = toCoord(form.longitude);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold text-navy-900">Report Road Damage</h1>
      <p className="mt-1 text-sm text-slate-600">
        {online ? "You are online." : "You are offline: your report will be saved on this device."} Reports are always saved locally first, so nothing is lost if the connection drops.
      </p>

      {result && <ResultCard result={result} />}

      <form onSubmit={submit} className="card mt-5 space-y-5" noValidate>
        <div>
          <label className="label" htmlFor="photo">Photograph *</label>
          <label htmlFor="photo" className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 p-4 text-center hover:border-teal-500">
            {preview ? <img src={preview} alt="Selected road damage preview" className="max-h-64 rounded" /> : <><ImagePlus className="text-slate-400" /><span className="text-sm text-slate-500">Tap to take or choose a photo (JPG or PNG)</span></>}
          </label>
          <input id="photo" type="file" accept="image/jpeg,image/png" capture="environment" className="sr-only"
            onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); }} />
          {file && <p className="mt-1 text-xs text-slate-500">{file.name} · {formatBytes(file.size)} (compressed automatically before saving)</p>}
          {errors.file && <p className="mt-1 text-sm text-critical">{errors.file}</p>}
        </div>

        <div>
          <label className="label" htmlFor="category">Road damage category *</label>
          <select id="category" className="input" value={form.category} onChange={set("category")}>
            <option value="">Select…</option>
            {CATEGORIES.map((c) => <option key={c.code} value={c.code}>{c.code === "OTHER" ? c.label : `${c.code} · ${c.label}`}</option>)}
          </select>
          {errors.category && <p className="mt-1 text-sm text-critical">{errors.category}</p>}
        </div>

        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" rows={3} maxLength={1000} className="input" value={form.description} onChange={set("description")} placeholder="e.g. Deep pothole in the left lane, near the school gate" />
          {errors.description && <p className="mt-1 text-sm text-critical">{errors.description}</p>}
        </div>

        <fieldset className="space-y-3">
          <legend className="label">Location * (GPS, map, or landmark)</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={useGps}><Crosshair size={16} /> Use my GPS location</button>
            <button type="button" className="btn-secondary" onClick={() => setShowMap((s) => !s)}><MapPin size={16} /> {showMap ? "Hide map" : "Pick on map"}</button>
          </div>
          {gpsMsg && <p className="text-xs text-slate-600" role="status">{gpsMsg}</p>}
          {showMap && (
            <Suspense fallback={<p className="text-xs text-slate-500">Loading map…</p>}>
              <LocationPicker lat={lat} lon={lon} onPick={(a, b) => setForm((f) => ({ ...f, latitude: a.toFixed(6), longitude: b.toFixed(6) }))} />
            </Suspense>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor="lat">Latitude</label><input id="lat" inputMode="decimal" className="input" value={form.latitude} onChange={set("latitude")} placeholder="e.g. 34.015100" /></div>
            <div><label className="label" htmlFor="lon">Longitude</label><input id="lon" inputMode="decimal" className="input" value={form.longitude} onChange={set("longitude")} placeholder="e.g. 71.524900" /></div>
          </div>
          <div><label className="label" htmlFor="landmark">Nearby landmark</label><input id="landmark" maxLength={200} className="input" value={form.landmark} onChange={set("landmark")} placeholder="e.g. Opposite the main bazaar mosque" /></div>
          {errors.location && <p className="text-sm text-critical">{errors.location}</p>}
        </fieldset>

        <div>
          <label className="label" htmlFor="contact">Contact (optional)</label>
          <input id="contact" maxLength={200} className="input" value={form.contactInfo} onChange={set("contactInfo")} placeholder="Phone or email. Visible to administrators only." />
        </div>

        {errors.submit && <p className="text-sm text-critical">{errors.submit}</p>}
        <button className="btn-primary w-full py-3" disabled={busy}>
          {busy ? <><Loader2 className="animate-spin" size={16} /> Saving…</> : online ? "Submit report" : "Save report offline"}
        </button>
      </form>
    </div>
  );
}

function ResultCard({ result }) {
  const { rec, img } = result;
  const compression = img.compressed ? ` Photo compressed from ${formatBytes(img.from)} to ${formatBytes(img.to)}.` : "";
  if (rec.status === "synced")
    return (
      <div className="mt-5 rounded-xl border border-green-300 bg-green-50 p-4 text-sm text-green-800" role="status">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 size={18} /> Report submitted and synchronized</p>
        <p className="mt-1">Report number {rec.serverId}. Priority: {rec.server?.priority_level} ({rec.server?.priority_score}).{compression}</p>
        <Link to="/my-reports" className="mt-2 inline-block font-semibold underline">View My Reports</Link>
      </div>
    );
  if (rec.status === "failed")
    return (
      <div className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800" role="alert">
        <p className="font-semibold">The server rejected this report</p>
        <p className="mt-1">{rec.lastError} It is still saved on this device; see My Reports.</p>
      </div>
    );
  return (
    <div className="mt-5 rounded-xl border border-orange-300 bg-orange-50 p-4 text-sm text-orange-900" role="status">
      <p className="flex items-center gap-2 font-semibold"><CloudOff size={18} /> Saved Offline – Waiting for Internet</p>
      <p className="mt-1">Your report and photo are stored safely on this device and will upload automatically when you are back online.{compression}</p>
      <Link to="/my-reports" className="mt-2 inline-block font-semibold underline">View My Reports</Link>
    </div>
  );
}

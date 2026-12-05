import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  CloudOff,
  Crosshair,
  ImagePlus,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { EASE, Reveal } from "../components/motion";
import useOnlineStatus from "../hooks/useOnlineStatus";
import { compressImage, formatBytes } from "../offline/image";
import { getLocalReport, saveReport, syncAll } from "../offline/queue";
import { CATEGORIES } from "../services/constants";

const LocationPicker = lazy(() => import("../components/LocationPicker"));
const ALLOWED = ["image/jpeg", "image/png"];
const empty = { category: "", description: "", latitude: "", longitude: "", landmark: "", contactInfo: "" };

function Section({ step, title, hint, children }) {
  return (
    <fieldset className="min-w-0 border-t border-line px-5 py-5 first:border-t-0 sm:px-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-3 flex items-baseline gap-3">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
          {step}
        </span>
        <div>
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {hint && <p className="mt-0.5 text-xs leading-5 text-muted">{hint}</p>}
        </div>
      </div>
      <div className="space-y-4 sm:pl-9">{children}</div>
    </fieldset>
  );
}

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
      window.scrollTo({ top: 0, behavior: "smooth" });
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
      <div className="mb-5">
        <p className="eyebrow">Citizen report</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Report road damage</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Your report is saved on this device first, so nothing is lost if the connection drops.
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-soft">
          <span className={`size-1.5 rounded-full ${online ? "bg-brand-600" : "bg-amber-500"}`} aria-hidden />
          {online ? "Online — uploads right away" : "Offline — saved and synced later"}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {result && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ duration: 0.32, ease: EASE }}
            className="overflow-hidden"
          >
            <ResultCard result={result} onReset={() => setResult(null)} />
          </motion.div>
        )}
      </AnimatePresence>

      <Reveal>
      <form onSubmit={submit} className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface" noValidate>
        {/* 1 — photo */}
        <Section step="1" title="Photograph the damage" hint="A clear, close-up photo helps the AI and reviewers.">
          <label
            htmlFor="photo"
            className="group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-surface-muted px-4 py-8 text-center transition-colors hover:border-brand-500 hover:bg-brand-50/40 focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/15"
          >
            {preview ? (
              <motion.img
                src={preview}
                alt="Selected road damage preview"
                className="max-h-72 w-auto rounded-lg object-contain"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, ease: EASE }}
              />
            ) : (
              <>
                <span className="grid size-11 place-items-center rounded-full bg-surface text-muted ring-1 ring-line">
                  <ImagePlus size={20} aria-hidden />
                </span>
                <span className="text-sm font-medium text-ink">Tap to take or choose a photo</span>
                <span className="text-xs text-muted">JPG or PNG · compressed automatically before saving</span>
              </>
            )}
          </label>
          <input
            id="photo"
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            className="sr-only"
            onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); }}
          />
          {file && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span className="truncate">{file.name} · {formatBytes(file.size)}</span>
              <button type="button" className="btn-ghost h-8 min-h-8 px-2 text-xs" onClick={() => setFile(null)}>
                <Trash2 size={13} aria-hidden /> Remove
              </button>
            </div>
          )}
          {errors.file && <p className="field-error" role="alert">{errors.file}</p>}
        </Section>

        {/* 2 — category + description */}
        <Section step="2" title="Describe the damage" hint="Pick the closest category; add detail if it helps.">
          <div>
            <span className="label">Road damage category *</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Road damage category">
              {CATEGORIES.map((c) => {
                const active = form.category === c.code;
                return (
                  <label
                    key={c.code}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-brand-600/40 ${
                      active
                        ? "border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600"
                        : "border-line-strong bg-surface text-ink-soft hover:bg-surface-muted"
                    }`}
                  >
                    <input
                      type="radio"
                      name="category"
                      value={c.code}
                      checked={active}
                      onChange={set("category")}
                      className="sr-only"
                    />
                    <span className="font-mono text-xs font-semibold">{c.code}</span>
                    <span className="leading-tight">{c.label}</span>
                  </label>
                );
              })}
            </div>
            {errors.category && <p className="field-error" role="alert">{errors.category}</p>}
          </div>

          <div>
            <label className="label" htmlFor="description">Description <span className="font-normal text-muted">(optional)</span></label>
            <textarea
              id="description"
              rows={3}
              maxLength={1000}
              className="input"
              value={form.description}
              onChange={set("description")}
              placeholder="e.g. Deep pothole in the left lane, near the school gate"
            />
            <p className="help mt-1 text-right tabular-nums">{form.description.length}/1000</p>
            {errors.description && <p className="field-error" role="alert">{errors.description}</p>}
          </div>
        </Section>

        {/* 3 — location */}
        <Section step="3" title="Pin the location" hint="Use GPS, tap the map, or type a landmark you can describe.">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={useGps}>
              <Crosshair size={16} aria-hidden /> Use my GPS location
            </button>
            <button type="button" className="btn-outline" onClick={() => setShowMap((s) => !s)} aria-expanded={showMap}>
              <MapPin size={16} aria-hidden /> {showMap ? "Hide map" : "Pick on map"}
            </button>
          </div>
          {gpsMsg && <p className="text-xs text-ink-soft" role="status">{gpsMsg}</p>}
          <AnimatePresence initial={false}>
            {showMap && (
              <motion.div
                key="map"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="overflow-hidden"
              >
                <Suspense fallback={<p className="py-2 text-xs text-muted">Loading map…</p>}>
                  <LocationPicker lat={lat} lon={lon} onPick={(a, b) => setForm((f) => ({ ...f, latitude: a.toFixed(6), longitude: b.toFixed(6) }))} />
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="lat">Latitude</label>
              <input id="lat" inputMode="decimal" className="input" value={form.latitude} onChange={set("latitude")} placeholder="e.g. 34.015100" />
            </div>
            <div>
              <label className="label" htmlFor="lon">Longitude</label>
              <input id="lon" inputMode="decimal" className="input" value={form.longitude} onChange={set("longitude")} placeholder="e.g. 71.524900" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="landmark">Nearby landmark</label>
            <input id="landmark" maxLength={200} className="input" value={form.landmark} onChange={set("landmark")} placeholder="e.g. Opposite the main bazaar mosque" />
            <p className="help mt-1">Coordinates or a landmark are required so crews can find the hazard.</p>
          </div>
          {errors.location && <p className="field-error" role="alert">{errors.location}</p>}
        </Section>

        {/* 4 — contact */}
        <Section step="4" title="Contact" hint="Optional — only administrators can see this.">
          <div>
            <label className="label" htmlFor="contact">Phone or email</label>
            <input id="contact" maxLength={200} className="input" value={form.contactInfo} onChange={set("contactInfo")} placeholder="So the team can follow up if needed" />
          </div>
        </Section>

        <div className="border-t border-line bg-surface-muted px-5 py-4 sm:px-6">
          {errors.submit && <p className="field-error mb-3" role="alert">{errors.submit}</p>}
          <button className="btn-primary h-11 min-h-11 w-full" disabled={busy}>
            {busy ? <><Loader2 className="animate-spin" size={16} aria-hidden /> Saving…</> : online ? "Submit report" : "Save report offline"}
          </button>
          <p className="mt-2 text-center text-xs text-muted">
            Reports are reviewed by road authorities; this is a decision-support tool, not an emergency service.
          </p>
        </div>
      </form>
      </Reveal>
    </div>
  );
}

function ResultCard({ result, onReset }) {
  const { rec, img } = result;
  const compression = img.compressed ? ` Photo compressed from ${formatBytes(img.from)} to ${formatBytes(img.to)}.` : "";

  if (rec.status === "synced")
    return (
      <div className="flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900" role="status">
        <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-600" size={20} aria-hidden />
        <div className="min-w-0">
          <p className="font-semibold">Report submitted and synchronized</p>
          <p className="mt-1 leading-6">
            Report number <b>{rec.serverId}</b>. Priority: <b>{rec.server?.priority_level}</b> ({rec.server?.priority_score}).{compression}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link to="/my-reports" className="link text-sm">View my reports</Link>
            <button type="button" className="link text-sm" onClick={onReset}>Report another</button>
          </div>
        </div>
      </div>
    );

  if (rec.status === "failed")
    return (
      <div className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900" role="alert">
        <ShieldAlert className="mt-0.5 shrink-0 text-red-600" size={20} aria-hidden />
        <div className="min-w-0">
          <p className="font-semibold">The server rejected this report</p>
          <p className="mt-1 leading-6">{rec.lastError} It is still saved on this device — see My reports.</p>
          <Link to="/my-reports" className="link mt-2 inline-block text-sm">Open my reports</Link>
        </div>
      </div>
    );

  return (
    <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">
      <CloudOff className="mt-0.5 shrink-0 text-amber-600" size={20} aria-hidden />
      <div className="min-w-0">
        <p className="font-semibold">Saved offline — waiting for internet</p>
        <p className="mt-1 leading-6">
          Your report and photo are stored safely on this device and will upload automatically when you reconnect.{compression}
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <Link to="/my-reports" className="link text-sm">View my reports</Link>
          <button type="button" className="link inline-flex items-center gap-1 text-sm" onClick={onReset}>
            <RefreshCw size={13} aria-hidden /> Report another
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MapPin, SlidersHorizontal } from "lucide-react";
import { PriorityBadge, SampleTag, StatusPill } from "../components/Badges";
import { EASE, Reveal } from "../components/motion";
import { getHazards } from "../services/api";
import { CATEGORIES, PRIORITY_COLORS, fmtDate } from "../services/constants";
import { hazardIcon } from "../services/mapIcons";

function FitBounds({ items }) {
  const map = useMap();
  useEffect(() => {
    if (items.length) map.fitBounds(items.map((i) => [i.latitude, i.longitude]), { padding: [40, 40], maxZoom: 15 });
  }, [items, map]);
  return null;
}

export default function MapPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [hideResolved, setHideResolved] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setLoading(true);
    getHazards({ damage_category: category || undefined, priority_level: level || undefined, include_resolved: !hideResolved })
      .then((d) => { setItems(d); setError(""); setSelected((s) => (s && d.find((x) => x.id === s.id)) || null); })
      .catch(() => setError("Could not load hazards. If you are offline, the last map data you viewed is shown when available."))
      .finally(() => setLoading(false));
  }, [category, level, hideResolved]);

  const hasSample = useMemo(() => items.some((i) => i.is_demo), [items]);

  return (
    <div className="space-y-5">
      <Reveal className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Live picture</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Hazard map</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Reported hazards on OpenStreetMap. Marker colour shows priority (green = resolved); shape and letter show the damage category.
          </p>
        </div>
      </Reveal>

      <Reveal className="rounded-2xl border border-line bg-surface p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-ink-soft">
            <SlidersHorizontal size={15} className="text-muted" aria-hidden /> Filters
          </div>
          <div className="min-w-[10rem] flex-1 sm:flex-none">
            <label className="label" htmlFor="f-cat">Category</label>
            <select id="f-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
          </div>
          <div className="min-w-[9rem] flex-1 sm:flex-none">
            <label className="label" htmlFor="f-lvl">Priority</label>
            <select id="f-lvl" className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">All priorities</option>
              {["Critical", "High", "Medium", "Low"].map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
          <label className="flex min-h-10 items-center gap-2 pb-0.5 text-sm text-ink-soft">
            <input type="checkbox" className="size-4 accent-brand-600" checked={hideResolved} onChange={(e) => setHideResolved(e.target.checked)} />
            Hide resolved
          </label>
          <div className="ml-auto flex items-center gap-2 pb-2.5 text-sm text-muted">
            {loading && <Loader2 className="animate-spin" size={14} aria-hidden />}
            {items.length} hazard{items.length === 1 ? "" : "s"}
          </div>
        </div>
      </Reveal>

      {error && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert">{error}</p>}
      {hasSample && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Some markers are <strong>sample data</strong> at invented demo locations, labelled “Sample data”. They are not real reports.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Reveal className="overflow-hidden rounded-2xl border border-line bg-surface">
          <MapContainer center={[30.3753, 69.3451]} zoom={5} style={{ height: 520 }} className="z-0">
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <FitBounds items={items} />
            {items.map((i) => (
              <Marker
                key={i.id}
                position={[i.latitude, i.longitude]}
                icon={hazardIcon(i.damage_category, i.priority_level, i.maintenance_status === "resolved", selected?.id === i.id)}
                eventHandlers={{ click: () => setSelected(i) }}
              />
            ))}
          </MapContainer>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-surface px-3 py-2.5 text-xs text-muted">
            {Object.entries(PRIORITY_COLORS).map(([k, c]) => (
              <span key={k} className="flex items-center gap-1.5">
                <i className="inline-block size-3 rounded-full" style={{ background: c }} aria-hidden /> {k}
              </span>
            ))}
            <span className="flex items-center gap-1.5">
              <i className="inline-block size-3 rounded-full bg-resolved" aria-hidden /> Resolved
            </span>
          </div>
        </Reveal>

        <aside className="self-start rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-24" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selected ? `incident-${selected.id}` : "empty"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              {!selected ? (
                <div className="text-center">
                  <motion.span
                    className="mx-auto grid size-11 place-items-center rounded-full bg-brand-50 text-brand-700"
                    animate={{ y: [0, -4, 0] }}
                    transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <MapPin size={20} aria-hidden />
                  </motion.span>
                  <h2 className="mt-3 text-sm font-semibold text-ink">Select a marker</h2>
                  <p className="mt-1.5 text-sm leading-6 text-muted">
                    Tap any marker to read the incident details, priority score and review status.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold tracking-tight text-ink">{selected.category_label}</h2>
                    {selected.is_demo && <SampleTag />}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <PriorityBadge level={selected.priority_level} score={selected.priority_score} />
                    <StatusPill verification={selected.verification_status} maintenance={selected.maintenance_status} />
                  </div>
                  <dl className="space-y-2 border-t border-line pt-3">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-muted">Location</dt>
                      <dd className="mt-0.5 text-ink-soft">
                        {selected.landmark || `${selected.latitude.toFixed(5)}, ${selected.longitude.toFixed(5)}`}
                      </dd>
                    </div>
                    {selected.description && (
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted">Description</dt>
                        <dd className="mt-0.5 leading-6 text-ink-soft">{selected.description}</dd>
                      </div>
                    )}
                  </dl>
                  <p className="border-t border-line pt-3 text-xs leading-5 text-muted">
                    Incident #{selected.id} · Reported {fmtDate(selected.created_at)}
                  </p>
                  <p className="text-xs leading-5 text-muted">
                    Verification: {selected.verification_status}. Unverified reports have not been reviewed by an administrator.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </aside>
      </div>
    </div>
  );
}

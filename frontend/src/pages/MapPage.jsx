import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { Loader2 } from "lucide-react";
import { PriorityBadge, SampleTag, StatusPill } from "../components/Badges";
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
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Hazard Map</h1>
        <p className="mt-1 text-sm text-slate-600">Reported road hazards on OpenStreetMap. Marker colour shows priority (green = resolved); marker shape and letters show the damage category.</p>
      </div>

      <div className="card flex flex-wrap items-end gap-3">
        <div><label className="label" htmlFor="f-cat">Category</label>
          <select id="f-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
          </select></div>
        <div><label className="label" htmlFor="f-lvl">Priority</label>
          <select id="f-lvl" className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All priorities</option>{["Critical", "High", "Medium", "Low"].map((l) => <option key={l}>{l}</option>)}
          </select></div>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={hideResolved} onChange={(e) => setHideResolved(e.target.checked)} /> Hide resolved</label>
        <div className="ml-auto flex items-center gap-2 pb-2 text-sm text-slate-600">{loading && <Loader2 className="animate-spin" size={14} />}{items.length} hazard{items.length === 1 ? "" : "s"}</div>
      </div>

      {error && <p className="rounded-lg bg-orange-50 p-3 text-sm text-orange-900" role="alert">{error}</p>}
      {hasSample && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Some markers are <strong>sample data</strong> at invented demo locations, labelled “Sample data”. They are not real reports.</p>}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="overflow-hidden rounded-xl border border-slate-200 lg:col-span-2">
          <MapContainer center={[30.3753, 69.3451]} zoom={5} style={{ height: 480 }}>
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <FitBounds items={items} />
            {items.map((i) => (
              <Marker key={i.id} position={[i.latitude, i.longitude]}
                icon={hazardIcon(i.damage_category, i.priority_level, i.maintenance_status === "resolved", selected?.id === i.id)}
                eventHandlers={{ click: () => setSelected(i) }} />
            ))}
          </MapContainer>
          <div className="flex flex-wrap gap-3 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {Object.entries(PRIORITY_COLORS).map(([k, c]) => <span key={k} className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-full" style={{ background: c }} />{k}</span>)}
            <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded-full bg-resolved" />Resolved</span>
          </div>
        </div>

        <aside className="card" aria-live="polite">
          {!selected ? <p className="text-sm text-slate-500">Select a marker to see incident details.</p> : (
            <div className="space-y-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-bold text-navy-900">{selected.category_label}</h2>
                {selected.is_demo && <SampleTag />}
              </div>
              <div className="flex flex-wrap gap-2"><PriorityBadge level={selected.priority_level} score={selected.priority_score} /><StatusPill verification={selected.verification_status} maintenance={selected.maintenance_status} /></div>
              <p><span className="font-medium">Location:</span> {selected.landmark || `${selected.latitude.toFixed(5)}, ${selected.longitude.toFixed(5)}`}</p>
              {selected.description && <p className="text-slate-600">{selected.description}</p>}
              <p className="text-xs text-slate-500">Incident #{selected.id} · Reported {fmtDate(selected.created_at)}</p>
              <p className="text-xs text-slate-500">Verification: {selected.verification_status}. Unverified reports have not been reviewed by an administrator.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

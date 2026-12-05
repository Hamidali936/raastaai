import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useEffect } from "react";
import { pickIcon } from "../services/mapIcons";

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}
function Recenter({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position, Math.max(map.getZoom(), 15));
  }, [position, map]);
  return null;
}

export default function LocationPicker({ lat, lon, onPick }) {
  const valid = Number.isFinite(lat) && Number.isFinite(lon);
  const position = valid ? [lat, lon] : null;
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <MapContainer center={position || [30.3753, 69.3451]} zoom={position ? 15 : 5} style={{ height: 260 }} scrollWheelZoom={false}>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <ClickHandler onPick={onPick} />
        <Recenter position={position} />
        {position && <Marker position={position} icon={pickIcon} />}
      </MapContainer>
      <p className="border-t border-line bg-surface-muted px-3 py-2 text-xs leading-5 text-muted">
        Tap the map to set the exact location. Map tiles need internet — you can type coordinates or a landmark instead.
      </p>
    </div>
  );
}

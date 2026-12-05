import L from "leaflet";
import { PRIORITY_COLORS, RESOLVED_COLOR } from "./constants";

const SHAPES = { D40: "50%", D20: "6px", D10: "2px", D00: "2px", OTHER: "50%" };

// Marker colour = priority (green when resolved). Shape + letter = damage category.
export function hazardIcon(category, level, resolved, selected = false) {
  const color = resolved ? RESOLVED_COLOR : PRIORITY_COLORS[level] || "#64748b";
  const rotate = category === "D10" ? "rotate(45deg)" : "none";
  const unrotate = category === "D10" ? "rotate(-45deg)" : "none";
  const size = selected ? 34 : 28;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;background:${color};border:3px solid ${selected ? "#0b1f3a" : "#fff"};
      border-radius:${SHAPES[category] || "50%"};transform:${rotate};box-shadow:0 1px 5px rgba(0,0,0,.45);
      display:flex;align-items:center;justify-content:center;color:#fff;font:700 10px system-ui">
      <span style="transform:${unrotate}">${category === "OTHER" ? "?" : category}</span></div>`,
  });
}

export const pickIcon = L.divIcon({
  className: "",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  html: '<div style="width:22px;height:22px;border-radius:50%;background:#14b8a6;border:3px solid #0b1f3a;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>',
});

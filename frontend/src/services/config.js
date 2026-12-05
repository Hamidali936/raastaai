// The admin dashboard is intentionally NOT listed in the public navigation.
// It is served from a non-obvious path (default "/admins") that only operators
// are expected to know. Set VITE_ADMIN_PATH at build time to change it, e.g.
//   VITE_ADMIN_PATH=/road-ops-7f3a
// Hiding the URL is defence-in-depth only: the API still enforces the admin
// role on every protected route.
function normalizeAdminPath(value) {
  const raw = (value || "").trim();
  if (!raw) return "/admins"; // never fall back to the obvious "/admin"
  return "/" + raw.replace(/^\/+/, "").replace(/\/+$/, "");
}

export const ADMIN_PATH = normalizeAdminPath(import.meta.env.VITE_ADMIN_PATH);

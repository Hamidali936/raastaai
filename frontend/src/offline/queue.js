// Offline-first report queue.
//
// Rules that keep reports safe:
//  1. Every report is written to IndexedDB FIRST, even when online.
//  2. A record (and its photo) is only marked "synced" after the server confirms.
//  3. Network errors / 5xx keep the report "pending" and it is retried automatically.
//  4. The stable clientReportId makes retries idempotent on the server (no duplicates).
//  5. Only a definite server rejection (4xx validation) becomes "failed" - and even
//     then the report stays on the device until the user deletes it or retries.
import api, { getReportStatuses } from "../services/api";
import { deleteReport, getAllReports, getReport, putReport } from "./db";

const bus = new EventTarget();
const notify = () => bus.dispatchEvent(new Event("change"));
export const subscribe = (fn) => {
  bus.addEventListener("change", fn);
  return () => bus.removeEventListener("change", fn);
};

export function newClientId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

export async function saveReport({ blob, name, type, category, description, latitude, longitude, landmark, contactInfo }) {
  const rec = {
    clientReportId: newClientId(),
    status: "pending", // pending | syncing | synced | failed
    attempts: 0,
    lastError: null,
    createdAt: new Date().toISOString(),
    syncedAt: null,
    serverId: null,
    server: null, // latest status fetched from the server
    category,
    description,
    latitude,
    longitude,
    landmark,
    contactInfo,
    image: blob,
    imageName: name,
    imageType: type,
  };
  await putReport(rec);
  notify();
  requestBackgroundSync();
  return rec;
}

export async function listLocalReports() {
  const all = await getAllReports();
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function pendingCount() {
  return (await getAllReports()).filter((r) => r.status === "pending" || r.status === "syncing").length;
}

// A crash or tab close during upload would leave "syncing" behind; make it pending again.
export async function recoverInterrupted() {
  for (const r of await getAllReports()) {
    if (r.status === "syncing") await putReport({ ...r, status: "pending" });
  }
  notify();
}

async function uploadOne(rec) {
  const fd = new FormData();
  fd.append("image", rec.image, rec.imageName || "report.jpg");
  fd.append("client_report_id", rec.clientReportId);
  fd.append("damage_category", rec.category);
  fd.append("description", rec.description || "");
  if (rec.latitude !== null && rec.latitude !== "" && rec.latitude !== undefined) fd.append("latitude", String(rec.latitude));
  if (rec.longitude !== null && rec.longitude !== "" && rec.longitude !== undefined) fd.append("longitude", String(rec.longitude));
  if (rec.landmark) fd.append("landmark", rec.landmark);
  if (rec.contactInfo) fd.append("contact_info", rec.contactInfo);
  return api.post("/reports", fd, { timeout: 60000 });
}

let syncPromise = null;

// Concurrent callers (startup, reconnect, "Sync now", the 30 s timer) share the
// same run instead of one of them silently doing nothing.
export function syncAll() {
  if (syncPromise) return syncPromise;
  if (!navigator.onLine) return Promise.resolve();
  syncPromise = (async () => {
    try {
      const todo = (await getAllReports())
        .filter((r) => r.status === "pending")
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      for (const original of todo) {
        const rec = await getReport(original.clientReportId); // re-read: may have changed
        if (!rec || rec.status !== "pending" || !rec.image) continue;
        await putReport({ ...rec, status: "syncing", attempts: rec.attempts + 1 });
        notify();
        try {
          const res = await uploadOne(rec);
          await putReport({
            ...rec,
            status: "synced", // 200 (already stored) and 201 (newly stored) both mean success
            attempts: rec.attempts + 1,
            lastError: null,
            syncedAt: new Date().toISOString(),
            serverId: res.data.id,
            server: {
              verification_status: res.data.verification_status,
              maintenance_status: res.data.maintenance_status,
              priority_score: res.data.priority_score,
              priority_level: res.data.priority_level,
            },
            image: null, // safe to free the photo: the server has it
          });
        } catch (err) {
          const code = err.response?.status;
          const definiteRejection = code && code >= 400 && code < 500 && code !== 408 && code !== 429;
          const detail = err.response?.data?.detail;
          await putReport({
            ...rec,
            status: definiteRejection ? "failed" : "pending", // keep retrying unless the server said no
            attempts: rec.attempts + 1,
            lastError: definiteRejection
              ? typeof detail === "string" ? detail : "The server rejected this report."
              : code ? `Server error (${code}). Will retry.` : "No connection. Will retry.",
          });
          if (!code) { notify(); break; } // offline again: stop and wait for reconnect
        }
        notify();
      }
    } catch (err) {
      console.error("Report sync failed", err);
    } finally {
      notify();
    }
  })().finally(() => {
    syncPromise = null;
  });
  return syncPromise;
}

export async function retryReport(id) {
  const rec = await getReport(id);
  if (!rec || !rec.image || rec.status === "synced") return;
  await putReport({ ...rec, status: "pending", lastError: null });
  notify();
  await syncAll();
  // If another sync was already running when we enqueued this retry, its
  // snapshot may not have included this record. Run again in that case.
  const after = await getReport(id);
  if (after?.status === "pending") await syncAll();
}

export async function removeReport(id) {
  const rec = await getReport(id);
  if (rec && rec.status !== "syncing") {
    await deleteReport(id);
    notify();
  }
}

export async function refreshServerStatuses() {
  if (!navigator.onLine) return;
  const synced = (await getAllReports()).filter((r) => r.status === "synced");
  if (!synced.length) return;
  try {
    const rows = await getReportStatuses(synced.map((r) => r.clientReportId));
    for (const row of rows) {
      const rec = await getReport(row.client_report_id);
      if (rec) await putReport({ ...rec, serverId: row.id, server: row });
    }
    notify();
  } catch {
    /* ignore: statuses are only informational */
  }
}

export function requestBackgroundSync() {
  if ("serviceWorker" in navigator && "SyncManager" in window) {
    navigator.serviceWorker.ready.then((reg) => reg.sync.register("raastaai-sync")).catch(() => {});
  }
}

let started = false;
export function startAutoSync() {
  if (started) return;
  started = true;
  recoverInterrupted().then(syncAll);
  // Fallback that works in every browser: retry whenever connectivity returns,
  // when the tab becomes visible again, and every 30 seconds while reports wait.
  window.addEventListener("online", () => syncAll());
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && syncAll());
  setInterval(async () => {
    if (navigator.onLine && (await pendingCount()) > 0) syncAll();
  }, 30000);
  navigator.serviceWorker?.addEventListener("message", (e) => e.data?.type === "SYNC_REPORTS" && syncAll());
}
export const getLocalReport = (id) => getReport(id);

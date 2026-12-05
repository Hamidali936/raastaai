// Tiny promise wrapper around IndexedDB. Each report (with its photo Blob) is one record.
const DB_NAME = "raastaai";
const STORE = "reports";
let dbPromise;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(STORE, { keyPath: "clientReportId" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function run(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    // Resolve with the request's result (value for get/getAll, key for put,
    // undefined for delete). Reading it only after the tx completes is safe.
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const putReport = (rec) => run("readwrite", (s) => s.put(rec));
export const getReport = (id) => run("readonly", (s) => s.get(id));
export const getAllReports = () => run("readonly", (s) => s.getAll());
export const deleteReport = (id) => run("readwrite", (s) => s.delete(id));

// The service worker is registered only in production builds (npm run build && npm run preview),
// because caching during development makes hot-reload confusing.
export function registerServiceWorker() {
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/service-worker.js").catch((e) => console.warn("SW failed", e));
    });
  }
}

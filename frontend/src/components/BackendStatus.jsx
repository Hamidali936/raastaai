import { useEffect, useState } from "react";
import { getHealth } from "../services/api";
import useOnlineStatus from "../hooks/useOnlineStatus";

export default function BackendStatus() {
  const [state, setState] = useState({ loading: true, data: null, error: false });
  const online = useOnlineStatus();

  useEffect(() => {
    if (!online) return;
    setState((s) => ({ ...s, loading: true }));
    getHealth()
      .then((data) => setState({ loading: false, data, error: false }))
      .catch(() => setState({ loading: false, data: null, error: true }));
  }, [online]);

  if (!online) return <span className="rounded-full bg-warn px-3 py-1 text-xs font-medium text-white">Offline</span>;
  if (state.loading) return <span className="text-xs text-slate-300">Checking server…</span>;
  if (state.error)
    return <span className="rounded-full bg-critical/90 px-3 py-1 text-xs font-medium text-white">Server unreachable</span>;
  return (
    <span className="rounded-full bg-teal-500 px-3 py-1 text-xs font-medium text-white">
      Server online · AI: {state.data.detection_mode === "model" ? "trained model" : state.data.detection_mode === "demo" ? "demo mode" : "unavailable"}
    </span>
  );
}

import { useEffect, useState } from "react";
import { getHealth } from "../services/api";
import useOnlineStatus from "../hooks/useOnlineStatus";

const MODE_LABEL = {
  model: "trained model",
  demo: "demo mode",
  unavailable: "AI unavailable",
};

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

  if (!online)
    return (
      <span className="badge bg-amber-50 text-amber-800" title="This device has no internet connection">
        <span className="relative flex size-2" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
        </span>
        Offline
      </span>
    );

  if (state.loading)
    return (
      <span className="badge bg-slate-100 text-muted">
        <span className="size-1.5 animate-pulse rounded-full bg-slate-400" aria-hidden />
        Checking server
      </span>
    );

  if (state.error)
    return (
      <span className="badge bg-red-50 text-red-700" title="The API did not respond">
        <span className="size-1.5 rounded-full bg-red-500" aria-hidden />
        Server unreachable
      </span>
    );

  return (
    <span
      className="badge bg-brand-50 text-brand-800"
      title={`Server online · Detection: ${MODE_LABEL[state.data.detection_mode] || "unknown"}`}
    >
      <span className="relative flex size-2" aria-hidden>
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-brand-600" />
      </span>
      Online · AI {MODE_LABEL[state.data.detection_mode] || "unknown"}
    </span>
  );
}

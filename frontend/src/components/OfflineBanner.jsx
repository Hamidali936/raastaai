import { useEffect, useState } from "react";
import { CloudUpload, WifiOff } from "lucide-react";
import useOnlineStatus from "../hooks/useOnlineStatus";
import { pendingCount, subscribe } from "../offline/queue";

export default function OfflineBanner() {
  const online = useOnlineStatus();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    const load = () => pendingCount().then(setPending);
    load();
    return subscribe(load);
  }, []);

  if (online && pending === 0) return null;

  return (
    <div
      className={`flex items-center justify-center gap-2 px-4 py-2 text-center text-sm font-medium ${
        online ? "bg-brand-50 text-brand-800" : "bg-amber-50 text-amber-900"
      }`}
      role="status"
    >
      {online ? <CloudUpload size={15} aria-hidden /> : <WifiOff size={15} aria-hidden />}
      <span>
        {!online
          ? `You are offline. Reports save on this device and upload when the connection returns.${
              pending ? ` (${pending} waiting)` : ""
            }`
          : `Uploading ${pending} saved report${pending === 1 ? "" : "s"}…`}
      </span>
    </div>
  );
}

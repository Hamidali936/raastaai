import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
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
    <div className={`px-4 py-2 text-center text-sm font-medium text-white ${online ? "bg-teal-600" : "bg-warn"}`} role="status">
      {!online && <WifiOff className="mr-2 inline" size={16} />}
      {!online
        ? `You are offline. You can still save reports; they will upload when the internet returns.${pending ? ` (${pending} waiting)` : ""}`
        : `Uploading ${pending} saved report${pending === 1 ? "" : "s"}…`}
    </div>
  );
}

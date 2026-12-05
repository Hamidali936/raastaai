import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CloudUpload, WifiOff } from "lucide-react";
import { EASE } from "./motion";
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
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      transition={{ duration: 0.3, ease: EASE }}
      className={`flex items-center justify-center gap-2 px-4 py-2 text-center text-sm font-medium ${
        online ? "bg-brand-50 text-brand-800" : "bg-amber-50 text-amber-900"
      }`}
      role="status"
    >
      <motion.span
        aria-hidden
        animate={online ? { y: [0, -2, 0] } : {}}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        className="grid place-items-center"
      >
        {online ? <CloudUpload size={15} /> : <WifiOff size={15} />}
      </motion.span>
      <span>
        {!online
          ? `You are offline. Reports save on this device and upload when the connection returns.${
              pending ? ` (${pending} waiting)` : ""
            }`
          : `Uploading ${pending} saved report${pending === 1 ? "" : "s"}…`}
      </span>
    </motion.div>
  );
}

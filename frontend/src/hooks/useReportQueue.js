import { useCallback, useEffect, useState } from "react";
import { listLocalReports, subscribe } from "../offline/queue";

export default function useReportQueue() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(
    () =>
      listLocalReports()
        .then((r) => setReports(r))
        .catch((err) => console.error("Could not read local reports", err))
        .finally(() => setLoading(false)),
    []
  );
  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);
  return { reports, loading, reload: load };
}

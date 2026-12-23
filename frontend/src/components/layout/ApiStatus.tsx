import { useEffect, useState } from "react";
import { getHealth } from "../../services/api";

type Status = "checking" | "online" | "offline";

const LABELS: Record<Status, string> = {
  checking: "Checking API",
  online: "API connected",
  offline: "API unreachable",
};

const DOTS: Record<Status, string> = {
  checking: "bg-faint",
  online: "bg-ok",
  offline: "bg-bad",
};

export function ApiStatus() {
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const check = () => {
      getHealth(controller.signal)
        .then(() => !cancelled && setStatus("online"))
        .catch(() => !cancelled && !controller.signal.aborted && setStatus("offline"));
    };

    check();
    const timer = window.setInterval(check, 30_000);
    return () => {
      cancelled = true;
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div
      role="status"
      className="flex items-center gap-2 text-xs text-muted"
      title={LABELS[status]}
    >
      <span aria-hidden="true" className={`size-2 rounded-full ${DOTS[status]}`} />
      <span className="hidden sm:inline">{LABELS[status]}</span>
      <span className="sr-only sm:hidden">{LABELS[status]}</span>
    </div>
  );
}

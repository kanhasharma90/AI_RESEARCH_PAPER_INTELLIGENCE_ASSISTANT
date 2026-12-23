import { useState } from "react";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Spinner } from "../components/ui/Feedback";
import { API_BASE_URL, getHealth } from "../services/api";

type Check =
  | { status: "idle" }
  | { status: "running" }
  | { status: "ok"; ms: number }
  | { status: "failed"; message: string };

export function SettingsPage() {
  const [check, setCheck] = useState<Check>({ status: "idle" });

  const runCheck = async () => {
    setCheck({ status: "running" });
    const started = performance.now();
    try {
      await getHealth();
      setCheck({ status: "ok", ms: Math.round(performance.now() - started) });
    } catch (error) {
      setCheck({
        status: "failed",
        message: error instanceof Error ? error.message : "The check failed.",
      });
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Settings"
        description="Connection settings for the backend this app talks to."
      />

      <section aria-labelledby="api-heading" className="mb-8">
        <h2 id="api-heading" className="mb-2 text-base font-semibold">
          Backend API
        </h2>
        <dl className="rounded-md border border-line bg-surface px-4 py-3 text-sm">
          <dt className="text-muted">Base URL</dt>
          <dd className="mt-0.5 break-all font-medium">{API_BASE_URL}</dd>
        </dl>
        <p className="mt-2 text-sm text-muted">
          To change it, set <code className="rounded bg-canvas px-1">VITE_API_BASE_URL</code>{" "}
          in <code className="rounded bg-canvas px-1">frontend/.env</code> and restart the
          dev server. The backend also has to allow this app's origin in its CORS settings.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={runCheck} disabled={check.status === "running"}>
            {check.status === "running" && <Spinner />}
            Test connection
          </Button>
          <span aria-live="polite" className="text-sm">
            {check.status === "ok" && (
              <Badge tone="ok">Connected in {check.ms} ms</Badge>
            )}
            {check.status === "failed" && <Badge tone="bad">Failed</Badge>}
          </span>
        </div>
        {check.status === "failed" && (
          <p role="alert" className="mt-2 text-sm text-bad">
            {check.message}
          </p>
        )}
      </section>

      <section aria-labelledby="access-heading">
        <h2 id="access-heading" className="mb-2 text-base font-semibold">
          Access
        </h2>
        <p className="text-sm text-muted">
          This app has no sign-in. It's built as a local development tool, so run
          the backend and frontend on your own machine and don't expose the API to
          a network you don't trust. Database credentials and the Gemini API key
          stay on the backend and are never sent to the browser.
        </p>
      </section>
    </div>
  );
}

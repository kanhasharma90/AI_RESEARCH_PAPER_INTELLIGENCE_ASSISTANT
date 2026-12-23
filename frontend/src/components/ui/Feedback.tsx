import type { ReactNode } from "react";
import { LoaderCircle, RotateCw, TriangleAlert } from "lucide-react";

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={`${className} animate-spin text-accent`}
    />
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 py-10 text-sm text-muted"
    >
      <Spinner />
      {label}
    </div>
  );
}

interface ErrorStateProps {
  error: Error | string;
  onRetry?: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const message = typeof error === "string" ? error : error.message;
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-md border border-bad/30 bg-bad-soft px-4 py-3 text-sm"
    >
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-bad" />
      <div className="min-w-0 flex-1">
        <p className="text-ink">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-bad/30 bg-surface px-2.5 py-1 text-xs font-medium text-bad hover:bg-bad-soft"
          >
            <RotateCw aria-hidden="true" className="size-3.5" />
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
}

export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <div className="rounded-md border border-dashed border-line-strong px-4 py-10 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</p>}
    </div>
  );
}

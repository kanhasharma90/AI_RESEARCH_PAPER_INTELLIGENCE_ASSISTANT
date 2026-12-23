import { Link } from "react-router-dom";
import { Check, FileText, RotateCw, TriangleAlert, X } from "lucide-react";
import { Badge } from "../ui/Badge";
import { Spinner } from "../ui/Feedback";
import { formatBytes, formatNumber } from "../../lib/format";
import type { UploadItem } from "../../hooks/useUploadQueue";

interface UploadRowProps {
  item: UploadItem;
  onRetry: () => void;
  onRemove: () => void;
}

function StatusBadge({ item }: { item: UploadItem }) {
  switch (item.status) {
    case "waiting":
      return <Badge>Waiting</Badge>;
    case "uploading":
      return (
        <Badge tone="accent">Uploading {Math.round(item.progress * 100)}%</Badge>
      );
    case "processing":
      return (
        <Badge tone="accent" icon={<Spinner className="size-3" />}>
          Processing
        </Badge>
      );
    case "completed":
      return (
        <Badge tone="ok" icon={<Check aria-hidden="true" className="size-3" />}>
          Completed
        </Badge>
      );
    default:
      return (
        <Badge tone="bad" icon={<TriangleAlert aria-hidden="true" className="size-3" />}>
          Failed
        </Badge>
      );
  }
}

export function UploadRow({ item, onRetry, onRemove }: UploadRowProps) {
  const removable = item.status !== "uploading" && item.status !== "processing";
  const percent = Math.round(item.progress * 100);

  return (
    <li className="px-4 py-3">
      <div className="flex items-start gap-3">
        <FileText aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="truncate text-sm font-medium">{item.file.name}</span>
            <span className="text-xs text-muted">{formatBytes(item.file.size)}</span>
            <span className="ml-auto" aria-live="polite">
              <StatusBadge item={item} />
            </span>
          </div>

          {item.status === "uploading" && (
            <div
              role="progressbar"
              aria-label={`Uploading ${item.file.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width]"
                style={{ width: `${percent}%` }}
              />
            </div>
          )}

          {item.status === "processing" && (
            <p className="mt-1.5 text-sm text-muted">
              Reading the text, creating embeddings and saving to the database.
              Longer papers take longer.
            </p>
          )}

          {item.status === "waiting" && item.message && (
            <p className="mt-1.5 text-sm text-muted">{item.message}</p>
          )}

          {item.status === "completed" && (
            <div className="mt-1.5 text-sm">
              <p className="text-muted">
                Added as <span className="font-medium text-ink">{item.paperId}</span>
                {item.pages != null && <>: {formatNumber(item.pages)} pages</>}
                {item.chunks != null && <>, {formatNumber(item.chunks)} searchable passages</>}
                . It's now available in Search and Chat.
              </p>
              {item.paperId && (
                <Link
                  to={`/library?q=${encodeURIComponent(item.paperId)}`}
                  className="mt-1 inline-block text-xs font-medium text-accent hover:underline"
                >
                  Open in library
                </Link>
              )}
            </div>
          )}

          {item.status === "failed" && (
            <div className="mt-1.5 text-sm">
              <p role="alert" className="text-bad">
                {item.message}
              </p>
              {item.errorCode &&
                (item.errorCode === "duplicate" || item.errorCode === "duplicate_file") &&
                item.paperId && (
                  <Link
                    to={`/library?q=${encodeURIComponent(item.paperId)}`}
                    className="mt-1 inline-block text-xs font-medium text-accent hover:underline"
                  >
                    Find it in the library
                  </Link>
                )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {item.status === "failed" && item.retryable && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded-md border border-line-strong px-2 py-1 text-xs font-medium hover:bg-canvas"
            >
              <RotateCw aria-hidden="true" className="size-3.5" />
              Try again
            </button>
          )}
          {removable && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${item.file.name} from the list`}
              className="rounded-md p-1.5 text-muted hover:bg-canvas hover:text-ink"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

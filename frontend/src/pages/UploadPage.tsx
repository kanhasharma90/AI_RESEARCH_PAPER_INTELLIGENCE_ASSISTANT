import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { DropZone } from "../components/ingestion/DropZone";
import { UploadRow } from "../components/ingestion/UploadRow";
import { useUploadQueue } from "../hooks/useUploadQueue";
import { formatBytes } from "../lib/format";

export function UploadPage() {
  const { items, limitBytes, activeCount, addFiles, retry, remove, clearFinished } =
    useUploadQueue();
  const hasFinished = items.some(
    (item) => item.status === "completed" || item.status === "failed",
  );

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Upload papers"
        description="Add PDFs to the collection. Each paper is read, split into passages, embedded and saved, then appears in the Library, Search and Chat."
      />

      <DropZone limitBytes={limitBytes} onFiles={(files) => void addFiles(files)} />

      <section aria-labelledby="rules-heading" className="mt-6">
        <h2 id="rules-heading" className="mb-2 text-sm font-semibold">
          Before you upload
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted">
          <li>
            The file name becomes the paper ID. A name like 1805.01956v1.pdf is
            recorded as an arXiv paper.
          </li>
          <li>
            A paper whose ID already exists is skipped, never overwritten. Rename
            the file if it's a different paper.
          </li>
          <li>
            The PDF needs selectable text. Scanned pages aren't read, because OCR
            isn't supported.
          </li>
          <li>
            Papers are processed one at a time, up to {formatBytes(limitBytes)}{" "}
            each. You can leave this page while they run.
          </li>
        </ul>
      </section>

      {items.length > 0 && (
        <section aria-labelledby="queue-heading" className="mt-8">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="queue-heading" className="text-base font-semibold">
              Uploads
              {activeCount > 0 && (
                <span className="ml-2 text-sm font-normal text-muted">
                  {activeCount} in progress
                </span>
              )}
            </h2>
            {hasFinished && (
              <Button variant="secondary" onClick={clearFinished} className="h-8">
                Clear finished
              </Button>
            )}
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
            {items.map((item) => (
              <UploadRow
                key={item.id}
                item={item}
                onRetry={() => retry(item.id)}
                onRemove={() => remove(item.id)}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

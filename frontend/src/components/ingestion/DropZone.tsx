import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { FileUp } from "lucide-react";
import { Button } from "../ui/Button";
import { formatBytes } from "../../lib/format";

interface DropZoneProps {
  limitBytes: number;
  onFiles: (files: File[]) => void;
}

export function DropZone({ limitBytes, onFiles }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  // dragenter/dragleave fire for every child element, so count them.
  const depth = useRef(0);

  const hasFiles = (event: DragEvent) =>
    Array.from(event.dataTransfer.types).includes("Files");

  const onDragEnter = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };

  const onDragLeave = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };

  const onDrop = (event: DragEvent) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth.current = 0;
    setDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length) onFiles(files);
  };

  return (
    <div
      role="group"
      aria-label="Upload PDF files"
      onDragEnter={onDragEnter}
      onDragOver={(event) => hasFiles(event) && event.preventDefault()}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`flex flex-col items-center gap-3 rounded-md border border-dashed px-6 py-10 text-center transition-colors ${
        dragging
          ? "border-accent bg-accent-soft"
          : "border-line-strong bg-surface"
      }`}
    >
      <FileUp
        aria-hidden="true"
        className={`size-8 ${dragging ? "text-accent" : "text-faint"}`}
      />
      <div>
        <p className="text-sm font-medium">
          {dragging ? "Drop to add these files" : "Drag PDF files here"}
        </p>
        <p className="mt-0.5 text-sm text-muted">
          or choose them from your computer. Up to {formatBytes(limitBytes)} each.
        </p>
      </div>
      <Button variant="secondary" onClick={() => inputRef.current?.click()}>
        Choose PDF files
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length) onFiles(files);
          // Allow choosing the same file again after removing it.
          event.target.value = "";
        }}
      />
    </div>
  );
}

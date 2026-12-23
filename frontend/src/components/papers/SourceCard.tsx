import { ChevronDown, ExternalLink } from "lucide-react";
import type { Source } from "../../types/api";
import { arxivUrl } from "../../lib/format";

interface SourceCardProps {
  source: Source;
  /** Short marker shown before the paper id, e.g. "S2" or "1". */
  label: string;
  open: boolean;
  onToggle: () => void;
  domId?: string;
}

export function SourceCard({ source, label, open, onToggle, domId }: SourceCardProps) {
  const link = arxivUrl(source.paper_id);
  const panelId = `${domId ?? source.chunk_id}-text`;

  return (
    <li
      id={domId}
      className="scroll-mt-20 rounded-md border border-line bg-surface px-4 py-3"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="rounded bg-accent-soft px-1.5 py-0.5 text-xs font-semibold text-accent-ink">
          {label}
        </span>
        <span className="font-medium">{source.paper_id}</span>
        {link && (
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
          >
            arXiv
            <ExternalLink aria-hidden="true" className="size-3" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
        <span className="text-sm text-muted">Page {source.page_number}</span>
        <span
          className="ml-auto text-xs tabular-nums text-muted"
          title="Cosine distance between the question and this chunk. Lower is closer."
        >
          Distance {source.distance.toFixed(4)}
        </span>
      </div>

      <p
        id={panelId}
        className={`mt-2 text-sm leading-relaxed text-ink/90 ${
          open
            ? "max-h-96 overflow-auto whitespace-pre-wrap"
            : "line-clamp-3"
        }`}
      >
        {source.text}
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
        >
          <ChevronDown
            aria-hidden="true"
            className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
          {open ? "Hide full excerpt" : "Show full excerpt"}
        </button>
        <span className="break-all text-xs text-faint">{source.chunk_id}</span>
      </div>
    </li>
  );
}

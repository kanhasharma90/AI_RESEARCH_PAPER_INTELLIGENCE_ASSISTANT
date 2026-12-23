import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Search } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/Feedback";
import { useAsync } from "../hooks/useAsync";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { listPapers } from "../services/api";
import { arxivUrl, formatNumber } from "../lib/format";

const PAGE_SIZE = 20;

export function ResearchLibraryPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(query, 300);

  useEffect(() => setPage(1), [debounced]);

  const papers = useAsync(
    (signal) => listPapers({ q: debounced, page, pageSize: PAGE_SIZE }, signal),
    [debounced, page],
  );

  const data = papers.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const first = data && data.total > 0 ? (data.page - 1) * data.page_size + 1 : 0;
  const last = data ? Math.min(data.total, data.page * data.page_size) : 0;

  return (
    <div>
      <PageHeader
        title="Research Library"
        description="Every paper in the database. Titles aren't stored, so papers are listed by their ID."
      />

      <div className="mb-4">
        <label htmlFor="library-filter" className="sr-only">
          Filter papers by ID
        </label>
        <div className="relative max-w-sm">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
          />
          <input
            id="library-filter"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by paper ID"
            className="h-9 w-full rounded-md border border-line-strong bg-surface pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {papers.error && (
        <div className="mb-4">
          <ErrorState error={papers.error} onRetry={papers.reload} />
        </div>
      )}

      {!data && !papers.error && <LoadingState label="Loading papers…" />}

      {data && data.items.length === 0 && (
        <EmptyState title={debounced ? "No papers match this filter" : "No papers yet"}>
          {debounced
            ? "Try a shorter part of the paper ID."
            : "Papers appear here after they're ingested into the database."}
        </EmptyState>
      )}

      {data && data.items.length > 0 && (
        <div
          className={`overflow-hidden rounded-md border border-line bg-surface transition-opacity ${
            papers.loading ? "opacity-60" : ""
          }`}
          aria-busy={papers.loading}
        >
          <div
            className="hidden grid-cols-[minmax(0,2fr)_7rem_6rem_6rem_7rem] gap-4 border-b border-line bg-canvas px-4 py-2 text-xs font-medium text-muted sm:grid"
            aria-hidden="true"
          >
            <span>Paper ID</span>
            <span>Source</span>
            <span className="text-right">Pages</span>
            <span className="text-right">Chunks</span>
            <span>Status</span>
          </div>
          <ul className="divide-y divide-line">
            {data.items.map((paper) => {
              const link = arxivUrl(paper.paper_id);
              return (
                <li
                  key={paper.paper_id}
                  className="grid grid-cols-2 gap-x-4 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[minmax(0,2fr)_7rem_6rem_6rem_7rem] sm:items-center"
                >
                  <div className="col-span-2 flex min-w-0 items-center gap-2 sm:col-span-1">
                    <span className="truncate font-medium">{paper.paper_id}</span>
                    {link && (
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="shrink-0 text-accent hover:text-accent-ink"
                        aria-label={`Open ${paper.paper_id} on arXiv (new tab)`}
                      >
                        <ExternalLink aria-hidden="true" className="size-3.5" />
                      </a>
                    )}
                  </div>
                  <span className="text-muted">
                    <span className="text-faint sm:hidden">Source: </span>
                    {paper.source ?? "Unknown"}
                  </span>
                  <span className="tabular-nums text-muted sm:text-right">
                    <span className="text-faint sm:hidden">Pages: </span>
                    {paper.total_pages ?? "Unknown"}
                  </span>
                  <span className="tabular-nums text-muted sm:text-right">
                    <span className="text-faint sm:hidden">Chunks: </span>
                    {formatNumber(paper.chunk_count)}
                  </span>
                  <span>
                    {paper.indexed ? (
                      <Badge tone="ok">Indexed</Badge>
                    ) : (
                      <Badge tone="warn">No chunks</Badge>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {data && data.total > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted" aria-live="polite">
            Showing {formatNumber(first)}–{formatNumber(last)} of{" "}
            {formatNumber(data.total)}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1 || papers.loading}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              Previous
            </Button>
            <span className="text-sm tabular-nums text-muted">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
              disabled={page >= totalPages || papers.loading}
            >
              Next
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/Feedback";
import { SourceCard } from "../components/papers/SourceCard";
import { searchChunks } from "../services/api";
import type { SearchResponse } from "../types/api";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; data: SearchResponse };

export function SemanticSearchPage() {
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState(10);
  const [hint, setHint] = useState<string | null>(null);
  const [state, setState] = useState<State>({ status: "idle" });
  const [open, setOpen] = useState<Set<string>>(new Set());
  const controller = useRef<AbortController | null>(null);
  const lastRequest = useRef({ text: "", k: 10 });

  const run = async (text: string, k: number) => {
    lastRequest.current = { text, k };
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;

    setState({ status: "loading" });
    setOpen(new Set());
    try {
      const data = await searchChunks(text, k, current.signal);
      if (!current.signal.aborted) setState({ status: "done", data });
    } catch (error) {
      if (current.signal.aborted) return;
      setState({
        status: "error",
        message: error instanceof Error ? error.message : "Search failed.",
      });
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const text = query.trim();
    if (!text) {
      setHint("Enter something to search for.");
      return;
    }
    setHint(null);
    void run(text, Math.min(20, Math.max(1, Math.round(topK) || 10)));
  };

  const toggle = (chunkId: string) =>
    setOpen((previous) => {
      const next = new Set(previous);
      if (next.has(chunkId)) next.delete(chunkId);
      else next.add(chunkId);
      return next;
    });

  return (
    <div>
      <PageHeader
        title="Semantic Search"
        description="Find the passages closest in meaning to your query. This returns excerpts only and doesn't generate an answer."
      />

      <form onSubmit={onSubmit} className="mb-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[16rem] flex-1">
            <label htmlFor="search-query" className="mb-1 block text-sm font-medium">
              Search query
            </label>
            <input
              id="search-query"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (hint) setHint(null);
              }}
              maxLength={5000}
              placeholder="Describe the idea you're looking for"
              className="h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="search-topk" className="mb-1 block text-sm font-medium">
              Results
            </label>
            <input
              id="search-topk"
              type="number"
              min={1}
              max={20}
              value={topK}
              onChange={(event) => setTopK(Number(event.target.value))}
              className="h-9 w-20 rounded-md border border-line-strong bg-surface px-3 text-sm"
            />
          </div>
          <Button type="submit" disabled={state.status === "loading"}>
            <Search aria-hidden="true" className="size-4" />
            Search
          </Button>
        </div>
        {hint && (
          <p role="alert" className="mt-1.5 text-xs text-bad">
            {hint}
          </p>
        )}
      </form>

      {state.status === "idle" && (
        <EmptyState title="Search the indexed papers">
          Results are ranked by distance. Lower means a closer match.
        </EmptyState>
      )}

      {state.status === "loading" && <LoadingState label="Searching…" />}

      {state.status === "error" && (
        <ErrorState
          error={state.message}
          onRetry={() => void run(lastRequest.current.text, lastRequest.current.k)}
        />
      )}

      {state.status === "done" &&
        (state.data.results.length === 0 ? (
          <EmptyState title="No passages found">
            The database returned no chunks. Check that papers have been ingested.
          </EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted" aria-live="polite">
              {state.data.results.length} result
              {state.data.results.length === 1 ? "" : "s"} for "{state.data.query}".
              Lower distance means a closer match.
            </p>
            <ul className="space-y-2">
              {state.data.results.map((result) => (
                <SourceCard
                  key={result.chunk_id}
                  source={result}
                  label={`#${result.rank}`}
                  open={open.has(result.chunk_id)}
                  onToggle={() => toggle(result.chunk_id)}
                />
              ))}
            </ul>
          </>
        ))}
    </div>
  );
}

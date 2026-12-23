import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUp } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorState, Spinner } from "../components/ui/Feedback";
import { ResponseView } from "../components/chat/ResponseView";
import { askQuestion } from "../services/api";
import type { ChatResponse } from "../types/api";

interface Turn {
  id: number;
  question: string;
  topK: number;
  status: "loading" | "done" | "error";
  data?: ChatResponse;
  error?: string;
}

const DEFAULT_TOP_K = 5;

export function ResearchChatPage() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [topK, setTopK] = useState(DEFAULT_TOP_K);
  const [hint, setHint] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const nextId = useRef(1);
  const autoStarted = useRef(false);

  const busy = turns.some((turn) => turn.status === "loading");

  const run = useCallback(async (id: number, question: string, k: number) => {
    try {
      const data = await askQuestion(question, k);
      setTurns((all) =>
        all.map((turn) =>
          turn.id === id ? { ...turn, status: "done", data, error: undefined } : turn,
        ),
      );
    } catch (error) {
      setTurns((all) =>
        all.map((turn) =>
          turn.id === id
            ? {
                ...turn,
                status: "error",
                error:
                  error instanceof Error
                    ? error.message
                    : "Something went wrong. Try again.",
              }
            : turn,
        ),
      );
    }
  }, []);

  const start = useCallback(
    (question: string, k: number) => {
      const id = nextId.current++;
      setTurns((all) => [...all, { id, question, topK: k, status: "loading" }]);
      void run(id, question, k);
    },
    [run],
  );

  const retry = (turn: Turn) => {
    setTurns((all) =>
      all.map((item) =>
        item.id === turn.id ? { ...item, status: "loading", error: undefined } : item,
      ),
    );
    void run(turn.id, turn.question, turn.topK);
  };

  // A question handed over from the dashboard (?q=...) is asked once.
  useEffect(() => {
    const initial = params.get("q")?.trim();
    if (initial && !autoStarted.current) {
      autoStarted.current = true;
      start(initial, DEFAULT_TOP_K);
      setParams({}, { replace: true });
    }
  }, [params, setParams, start]);

  // Bring a newly asked question into view.
  const lastId = turns.length ? turns[turns.length - 1].id : null;
  useEffect(() => {
    if (lastId !== null) {
      document.getElementById(`turn-${lastId}`)?.scrollIntoView({ block: "start" });
    }
  }, [lastId]);

  const submit = () => {
    const question = draft.trim();
    if (!question) {
      setHint("Enter a question to continue.");
      return;
    }
    if (busy) return;
    const k = Math.min(20, Math.max(1, Math.round(topK) || DEFAULT_TOP_K));
    setHint(null);
    setDraft("");
    start(question, k);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-9rem)] flex-col">
      <PageHeader
        title="AI Research Chat"
        description="Ask a question and get an answer built only from retrieved excerpts, with its citations and claims checked."
      />

      <div className="flex-1 space-y-10 pb-6">
        {turns.length === 0 ? (
          <EmptyState title="Ask about the indexed papers">
            Each answer lists the excerpts it was built from and checks every
            claim against them. Press Enter to send, or Shift+Enter for a new
            line.
          </EmptyState>
        ) : (
          turns.map((turn) => (
            <article
              key={turn.id}
              id={`turn-${turn.id}`}
              aria-label={`Question: ${turn.question}`}
              className="scroll-mt-20 space-y-4"
            >
              <h2 className="max-w-[68ch] text-base font-semibold leading-snug">
                {turn.question}
              </h2>

              {turn.status === "loading" && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-md border border-line bg-surface px-5 py-4 text-sm text-muted"
                >
                  <Spinner className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Retrieving sources, writing the answer, then checking it
                    against the excerpts. This can take a little while.
                  </span>
                </div>
              )}

              {turn.status === "error" && (
                <ErrorState error={turn.error ?? "Request failed."} onRetry={() => retry(turn)} />
              )}

              {turn.status === "done" && turn.data && (
                <ResponseView data={turn.data} turnId={turn.id} />
              )}
            </article>
          ))
        )}
      </div>

      <form
        onSubmit={onSubmit}
        className="sticky bottom-0 -mx-4 border-t border-line bg-canvas px-4 py-3 sm:-mx-6 sm:px-6"
      >
        <div className="rounded-md border border-line-strong bg-surface focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <label htmlFor="question" className="sr-only">
            Your question
          </label>
          <textarea
            id="question"
            rows={2}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (hint) setHint(null);
            }}
            onKeyDown={onKeyDown}
            maxLength={5000}
            placeholder="Ask about methods, results or limitations in the papers"
            className="block w-full resize-none rounded-md bg-transparent px-3 pt-2.5 text-sm outline-none focus-visible:outline-none"
          />
          <div className="flex items-center justify-between gap-3 px-3 pb-2">
            <label className="flex items-center gap-2 text-xs text-muted">
              Sources to retrieve
              <input
                type="number"
                min={1}
                max={20}
                value={topK}
                onChange={(event) => setTopK(Number(event.target.value))}
                className="h-7 w-14 rounded border border-line-strong bg-surface px-1.5 text-sm text-ink"
              />
            </label>
            <Button type="submit" disabled={busy} className="h-8 px-3">
              {busy ? <Spinner className="size-4 text-white" /> : <ArrowUp aria-hidden="true" className="size-4" />}
              Ask
            </Button>
          </div>
        </div>
        {hint && (
          <p role="alert" className="mt-1.5 text-xs text-bad">
            {hint}
          </p>
        )}
      </form>
    </div>
  );
}

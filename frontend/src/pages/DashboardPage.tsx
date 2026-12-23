import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUp, BookOpen, ChevronRight, Search } from "lucide-react";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { ErrorState, LoadingState } from "../components/ui/Feedback";
import { useAsync } from "../hooks/useAsync";
import { getStats } from "../services/api";
import { formatNumber } from "../lib/format";

function Stat({
  label,
  value,
  note,
  attention = false,
}: {
  label: string;
  value: number;
  note?: ReactNode;
  attention?: boolean;
}) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd
        className={`mt-1 text-2xl font-semibold tabular-nums ${
          attention ? "text-warn" : "text-ink"
        }`}
      >
        {formatNumber(value)}
      </dd>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

function ActionLink({
  to,
  icon,
  title,
  description,
}: {
  to: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-3 px-4 py-3 hover:bg-canvas"
    >
      <span className="text-muted group-hover:text-accent">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted">{description}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-4 text-faint" />
    </Link>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [hint, setHint] = useState<string | null>(null);
  const stats = useAsync(getStats, []);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const text = question.trim();
    if (!text) {
      setHint("Enter a question to continue.");
      return;
    }
    navigate(`/chat?q=${encodeURIComponent(text)}`);
  };

  const data = stats.data;
  const withoutChunks = data ? data.total_papers - data.papers_with_chunks : 0;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="An overview of the research collection indexed in your database."
      />

      <section aria-label="Collection overview" className="mb-8">
        {stats.error && !data ? (
          <ErrorState error={stats.error} onRetry={stats.reload} />
        ) : !data ? (
          <LoadingState label="Reading collection statistics…" />
        ) : (
          <dl className="grid grid-cols-2 divide-line rounded-md border border-line bg-surface max-sm:divide-y lg:grid-cols-4 lg:divide-x [&>*:nth-child(2n)]:max-lg:border-l [&>*:nth-child(2n)]:max-lg:border-line [&>*:nth-child(n+3)]:max-lg:border-t [&>*:nth-child(n+3)]:max-lg:border-line">
            <Stat label="Papers" value={data.total_papers} />
            <Stat
              label="Indexed chunks"
              value={data.total_chunks}
              note="Text passages with embeddings stored"
            />
            <Stat
              label="Papers with chunks"
              value={data.papers_with_chunks}
              note={
                withoutChunks > 0
                  ? `${formatNumber(withoutChunks)} paper${withoutChunks === 1 ? " has" : "s have"} no chunks yet`
                  : "Every paper is searchable"
              }
              attention={withoutChunks > 0}
            />
            <Stat
              label="Chunks missing embeddings"
              value={data.chunks_without_embeddings}
              note={
                data.chunks_without_embeddings > 0
                  ? "These are skipped by search"
                  : "None"
              }
              attention={data.chunks_without_embeddings > 0}
            />
          </dl>
        )}
        {stats.error && data && (
          <div className="mt-3">
            <ErrorState error={stats.error} onRetry={stats.reload} />
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="ask-heading">
          <h2 id="ask-heading" className="mb-2 text-base font-semibold">
            Ask a question
          </h2>
          <p className="mb-3 max-w-prose text-sm text-muted">
            Answers come only from retrieved excerpts, and each claim is
            checked against them.
          </p>
          <form onSubmit={onSubmit}>
            <label htmlFor="dash-question" className="sr-only">
              Your question
            </label>
            <textarea
              id="dash-question"
              rows={3}
              value={question}
              maxLength={5000}
              onChange={(event) => {
                setQuestion(event.target.value);
                if (hint) setHint(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Ask about methods, results or limitations in the papers"
              className="block w-full resize-none rounded-md border border-line-strong bg-surface px-3 py-2.5 text-sm"
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <span role="alert" className="text-xs text-bad">
                {hint}
              </span>
              <Button type="submit">
                <ArrowUp aria-hidden="true" className="size-4" />
                Ask
              </Button>
            </div>
          </form>
        </section>

        <section aria-labelledby="go-heading">
          <h2 id="go-heading" className="mb-2 text-base font-semibold">
            Browse and search
          </h2>
          <div className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
            <ActionLink
              to="/library"
              icon={<BookOpen aria-hidden="true" className="size-4" />}
              title="Research library"
              description="Browse every ingested paper"
            />
            <ActionLink
              to="/search"
              icon={<Search aria-hidden="true" className="size-4" />}
              title="Semantic search"
              description="Find passages by meaning"
            />
          </div>
        </section>
      </div>

      <section aria-labelledby="missing-heading" className="mt-10 max-w-prose">
        <h2 id="missing-heading" className="mb-1 text-base font-semibold">
          Not tracked yet
        </h2>
        <p className="text-sm text-muted">
          Recent ingestion activity, failed ingestion counts and recently
          added papers aren't shown yet. The API doesn't expose when papers
          were added, and the ingestion log is overwritten on every run. They
          will appear here once the backend provides that data.
        </p>
      </section>
    </div>
  );
}

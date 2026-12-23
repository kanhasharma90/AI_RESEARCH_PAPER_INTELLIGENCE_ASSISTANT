import { useEffect, useState } from "react";
import { Badge } from "../ui/Badge";
import { EmptyState } from "../ui/Feedback";
import { SourceCard } from "../papers/SourceCard";
import { AnswerText } from "./AnswerText";
import { VerificationPanel } from "./VerificationPanel";
import type { ChatResponse } from "../../types/api";

type Tab = "verification" | "sources";

export function ResponseView({ data, turnId }: { data: ChatResponse; turnId: number }) {
  const [tab, setTab] = useState<Tab>("verification");
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [scrollTo, setScrollTo] = useState<number | null>(null);

  const sources = data.sources ?? [];
  const invalid = data.citation_validation?.invalid ?? [];
  const claims = data.claim_verification?.claims ?? null;
  const supported = claims?.filter((claim) => claim.verdict === "SUPPORTED").length ?? 0;

  const toggle = (rank: number) =>
    setOpen((previous) => {
      const next = new Set(previous);
      if (next.has(rank)) next.delete(rank);
      else next.add(rank);
      return next;
    });

  const openSource = (rank: number) => {
    setTab("sources");
    setOpen((previous) => new Set(previous).add(rank));
    setScrollTo(rank);
  };

  // Scroll after the sources tab has rendered.
  useEffect(() => {
    if (scrollTo !== null && tab === "sources") {
      document
        .getElementById(`source-${turnId}-${scrollTo}`)
        ?.scrollIntoView({ block: "center" });
      setScrollTo(null);
    }
  }, [scrollTo, tab, turnId]);

  const citationTone =
    data.citation_validation?.status === "passed"
      ? "ok"
      : data.citation_validation?.status === "warning"
        ? invalid.length > 0
          ? "bad"
          : "warn"
        : "neutral";

  const citationLabel =
    data.citation_validation?.status === "passed"
      ? "Citations match sources"
      : data.citation_validation?.status === "warning"
        ? invalid.length > 0
          ? "Citation mismatch"
          : "No citations found"
        : "Citations not checked";

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-line bg-surface px-5 py-4">
        <AnswerText text={data.answer} invalidCitations={invalid} />
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <Badge tone={citationTone}>{citationLabel}</Badge>
          {claims !== null && claims.length > 0 && (
            <Badge tone={supported === claims.length ? "ok" : "neutral"}>
              {supported} of {claims.length} claims supported
            </Badge>
          )}
          {sources.length > 0 && (
            <Badge>
              {sources.length} source{sources.length === 1 ? "" : "s"} retrieved
            </Badge>
          )}
        </div>
      </div>

      <div>
        <div role="tablist" aria-label="Answer details" className="flex gap-1 border-b border-line">
          {(
            [
              ["verification", "Verification"],
              ["sources", `Sources (${sources.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              type="button"
              id={`tab-${turnId}-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${turnId}-${id}`}
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                tab === id
                  ? "border-accent text-accent-ink"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div
          role="tabpanel"
          id={`panel-${turnId}-${tab}`}
          aria-labelledby={`tab-${turnId}-${tab}`}
          className="pt-4"
        >
          {tab === "verification" ? (
            <VerificationPanel data={data} onOpenSource={openSource} />
          ) : sources.length === 0 ? (
            <EmptyState title="No sources were retrieved">
              The database returned no chunks for this question.
            </EmptyState>
          ) : (
            <ul className="space-y-2">
              {sources.map((source) => (
                <SourceCard
                  key={source.chunk_id}
                  source={source}
                  label={`S${source.rank}`}
                  domId={`source-${turnId}-${source.rank}`}
                  open={open.has(source.rank)}
                  onToggle={() => toggle(source.rank)}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

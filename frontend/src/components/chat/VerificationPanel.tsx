import type { ReactNode } from "react";
import { Badge } from "../ui/Badge";
import { VerdictBadge } from "./verdicts";
import { parseSourceId } from "../../lib/format";
import type { ChatResponse } from "../../types/api";

interface VerificationPanelProps {
  data: ChatResponse;
  onOpenSource: (rank: number) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Unavailable({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted">{children}</p>;
}

function SourceChips({
  ids,
  sourceCount,
  onOpenSource,
}: {
  ids: string[];
  sourceCount: number;
  onOpenSource: (rank: number) => void;
}) {
  if (!ids.length) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {ids.map((id) => {
        const rank = parseSourceId(id);
        const valid = rank !== null && rank >= 1 && rank <= sourceCount;
        return valid ? (
          <button
            key={id}
            type="button"
            onClick={() => onOpenSource(rank)}
            aria-label={`Show source ${rank}`}
            className="rounded bg-accent-soft px-1.5 py-0.5 text-xs font-semibold text-accent-ink hover:bg-accent/15"
          >
            {id}
          </button>
        ) : (
          <span
            key={id}
            className="rounded bg-canvas px-1.5 py-0.5 text-xs text-muted"
          >
            {id}
          </span>
        );
      })}
    </span>
  );
}

function CitationCheck({ data }: { data: ChatResponse }) {
  const validation = data.citation_validation;
  const found = validation?.found ?? [];
  const invalid = validation?.invalid ?? [];

  if (!validation || validation.status === "not_checked") {
    return (
      <div className="space-y-1.5 text-sm">
        <Badge>Not checked</Badge>
        <p className="text-muted">
          No sources were retrieved, so there was nothing to check citations
          against.
        </p>
      </div>
    );
  }

  if (validation.status === "passed") {
    return (
      <div className="space-y-1.5 text-sm">
        <Badge tone="ok">Passed</Badge>
        <p className="text-muted">
          All {found.length} cited paper and page pair
          {found.length === 1 ? "" : "s"} match retrieved sources. This
          confirms the pages were retrieved, not that they support each
          statement.
        </p>
      </div>
    );
  }

  if (invalid.length > 0) {
    return (
      <div className="space-y-1.5 text-sm">
        <Badge tone="bad">Mismatch</Badge>
        <p className="text-muted">
          These citations don't match any retrieved paper and page:
        </p>
        <ul className="list-disc pl-5 text-bad">
          {invalid.map((citation) => (
            <li key={citation}>{citation}</li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 text-sm">
      <Badge tone="warn">No citations found</Badge>
      <p className="text-muted">
        The answer has no citations in the expected "(Paper ID, p. N)" format,
        so none could be checked.
      </p>
    </div>
  );
}

export function VerificationPanel({ data, onOpenSource }: VerificationPanelProps) {
  const sourceCount = data.sources?.length ?? 0;
  const assessment = data.question_assessment;
  const claims = data.claim_verification?.claims ?? null;
  const warnings = data.warnings ?? [];

  return (
    <div>
      {warnings.length > 0 && (
        <ul
          role="alert"
          className="mb-4 space-y-1 rounded-md border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn"
        >
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      <Section title="Citation check">
        <CitationCheck data={data} />
      </Section>

      <Section title="Original question">
        {!assessment ? (
          <Unavailable>
            The assessment of the original question didn't complete.
          </Unavailable>
        ) : assessment.verdict === "NOT_APPLICABLE" ? (
          <div className="space-y-1.5 text-sm">
            <VerdictBadge verdict="NOT_APPLICABLE" />
            <p className="text-muted">
              This is an open-ended question, so there is no single statement
              to score.
              {assessment.explanation ? ` ${assessment.explanation}` : ""}
            </p>
          </div>
        ) : (
          <div className="space-y-2 text-sm">
            {assessment.proposition && (
              <p className="font-medium">{assessment.proposition}</p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <VerdictBadge verdict={assessment.verdict} />
              <SourceChips
                ids={assessment.evidence_source_ids ?? []}
                sourceCount={sourceCount}
                onOpenSource={onOpenSource}
              />
            </div>
            <p className="text-muted">{assessment.explanation}</p>
          </div>
        )}
      </Section>

      <Section title="Claims in the answer">
        {claims === null ? (
          <Unavailable>The claim check didn't complete.</Unavailable>
        ) : claims.length === 0 ? (
          <Unavailable>
            No substantive claims about the papers were extracted from the
            answer. Statements about missing evidence aren't scored.
          </Unavailable>
        ) : (
          <ol className="space-y-4">
            {claims.map((claim, index) => (
              <li key={index} className="text-sm">
                <p className="font-medium">{claim.claim}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <VerdictBadge verdict={claim.verdict} />
                  <SourceChips
                    ids={claim.evidence_source_ids ?? []}
                    sourceCount={sourceCount}
                    onOpenSource={onOpenSource}
                  />
                </div>
                {claim.explanation && (
                  <p className="mt-1.5 text-muted">{claim.explanation}</p>
                )}
                {(claim.verified_quotes ?? []).map((quote, i) => (
                  <blockquote
                    key={i}
                    className="mt-2 border-l-2 border-accent/40 pl-3 text-[0.8125rem] leading-relaxed text-ink/80"
                  >
                    {quote.quote}
                    <footer className="mt-0.5 text-xs text-muted">
                      Exact match found in source {quote.source_id}
                    </footer>
                  </blockquote>
                ))}
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-xs text-muted">
          "Not established" means the retrieved excerpts don't confirm a
          statement. It doesn't mean the statement is false.
        </p>
      </Section>
    </div>
  );
}

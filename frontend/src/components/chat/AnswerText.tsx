import type { ReactNode } from "react";

interface AnswerTextProps {
  text: string;
  /** Citation strings the backend reported as not matching a retrieved source. */
  invalidCitations: string[];
}

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "h"; text: string }
  | { kind: "ul" | "ol"; items: string[] };

const BULLET = /^\s*[*\-•]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;

/** Minimal, safe rendering of the Markdown Gemini tends to produce. */
function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let current: Block | null = null;

  const flush = () => {
    if (current) blocks.push(current);
    current = null;
  };

  for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
    if (!line.trim()) {
      flush();
      continue;
    }
    const heading = HEADING.exec(line);
    const bullet = BULLET.exec(line);
    const numbered = NUMBERED.exec(line);

    if (heading) {
      flush();
      blocks.push({ kind: "h", text: heading[1] });
    } else if (bullet) {
      if (current?.kind !== "ul") {
        flush();
        current = { kind: "ul", items: [] };
      }
      current.items.push(bullet[1]);
    } else if (numbered) {
      if (current?.kind !== "ol") {
        flush();
        current = { kind: "ol", items: [] };
      }
      current.items.push(numbered[1]);
    } else {
      if (current?.kind !== "p") {
        flush();
        current = { kind: "p", lines: [] };
      }
      current.lines.push(line.trim());
    }
  }
  flush();
  return blocks;
}

const INLINE = /(\*\*[^*]+\*\*|\(Paper\s[^)]*\))/g;
const CITATION = /Paper\s+([^,\s)]+)\s*,?\s*(?:pp?\.?|pages?)\s*(\d+)/i;

function renderInline(text: string, invalid: Set<string>): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if (!part) return null;

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    if (/^\(Paper\s/.test(part)) {
      const match = CITATION.exec(part);
      // Citations stay neutral unless the backend flagged them: formatting
      // alone never marks a citation as verified.
      const mismatched = Boolean(
        match && invalid.has(`Paper ${match[1]}, p. ${match[2]}`),
      );
      return (
        <span
          key={index}
          className={`whitespace-nowrap rounded px-1 text-[0.8125rem] ${
            mismatched
              ? "border border-bad/40 bg-bad-soft text-bad"
              : "bg-accent-soft text-accent-ink"
          }`}
          title={mismatched ? "Not matched to any retrieved source" : undefined}
        >
          {part}
          {mismatched && (
            <span className="sr-only"> (not matched to a retrieved source)</span>
          )}
        </span>
      );
    }

    return part;
  });
}

export function AnswerText({ text, invalidCitations }: AnswerTextProps) {
  const invalid = new Set(invalidCitations);
  const blocks = parseBlocks(text);

  return (
    <div className="max-w-[68ch] space-y-3 text-[0.9375rem] leading-[1.7]">
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "h":
            return (
              <p key={index} className="pt-1 font-semibold">
                {renderInline(block.text, invalid)}
              </p>
            );
          case "ul":
            return (
              <ul key={index} className="list-disc space-y-1.5 pl-5">
                {block.items.map((item, i) => (
                  <li key={i}>{renderInline(item, invalid)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={index} className="list-decimal space-y-1.5 pl-5">
                {block.items.map((item, i) => (
                  <li key={i}>{renderInline(item, invalid)}</li>
                ))}
              </ol>
            );
          default:
            return (
              <p key={index} className="whitespace-pre-line">
                {renderInline(block.lines.join("\n"), invalid)}
              </p>
            );
        }
      })}
    </div>
  );
}

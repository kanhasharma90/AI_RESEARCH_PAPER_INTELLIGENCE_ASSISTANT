import { Check, CircleHelp, Minus, X } from "lucide-react";
import { Badge } from "../ui/Badge";
import type { QuestionVerdict } from "../../types/api";

const ICON = "size-3";

export function VerdictBadge({ verdict }: { verdict: QuestionVerdict }) {
  switch (verdict) {
    case "SUPPORTED":
      return (
        <Badge tone="ok" icon={<Check aria-hidden="true" className={ICON} />}>
          Supported
        </Badge>
      );
    case "CONTRADICTED":
      return (
        <Badge tone="bad" icon={<X aria-hidden="true" className={ICON} />}>
          Contradicted
        </Badge>
      );
    case "NOT_ESTABLISHED":
      return (
        <Badge tone="warn" icon={<Minus aria-hidden="true" className={ICON} />}>
          Not established
        </Badge>
      );
    case "NOT_APPLICABLE":
      return <Badge>Not applicable</Badge>;
    default:
      return (
        <Badge icon={<CircleHelp aria-hidden="true" className={ICON} />}>
          Uncertain
        </Badge>
      );
  }
}

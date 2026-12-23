import { Link } from "react-router-dom";
import { EmptyState } from "../components/ui/Feedback";

export function NotFoundPage() {
  return (
    <EmptyState title="This page doesn't exist">
      Go back to the <Link className="text-accent underline" to="/">dashboard</Link>.
    </EmptyState>
  );
}

import { Link } from "react-router-dom";
import { Link2 } from "lucide-react";

export default function Logo() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 rounded-md font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Link2 className="size-4" aria-hidden="true" />
      </span>
      <span>Shortly</span>
    </Link>
  );
}

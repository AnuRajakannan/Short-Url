import { ArrowRight, Link2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SHORTCUTS = [
  { to: "/urls", label: "Manage all URLs", hint: "Search, edit and delete", icon: Link2 },
  { to: "/urls/create", label: "Create with options", hint: "Full-page form", icon: Plus },
];

export default function Shortcuts() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Shortcuts</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-1">
        {SHORTCUTS.map(({ to, label, hint, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group flex flex-1 items-center gap-3 rounded-lg p-2 outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground group-hover:bg-background">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
            <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

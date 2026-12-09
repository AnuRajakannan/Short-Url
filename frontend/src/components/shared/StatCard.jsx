import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TONES = {
  teal: "bg-chart-1/15 text-primary",
  amber: "bg-chart-2/25 text-foreground",
  coral: "bg-chart-3/20 text-foreground",
  indigo: "bg-chart-4/15 text-chart-4",
};

export default function StatCard({ icon: Icon, label, value, hint, tone = "teal" }) {
  return (
    <Card className="transition-shadow hover:ring-foreground/20">
      <CardContent className="flex items-start gap-4">
        <div className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", TONES[tone])}>
          <Icon className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-0.5 font-heading text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

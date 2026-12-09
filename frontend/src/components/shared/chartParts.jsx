// Shared Recharts styling: colours come from the theme tokens, so charts
// follow light/dark automatically.
export const axisProps = {
  tickLine: false,
  axisLine: false,
  tick: { fill: "var(--muted-foreground)", fontSize: 12 },
};

export const gridProps = { stroke: "var(--border)", strokeDasharray: "3 4", vertical: false };

export function ChartTooltip({ active, payload, label, unit = "" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {label && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey ?? p.name} className="flex items-center gap-2 tabular-nums">
          <span className="size-2 rounded-full" style={{ background: p.color ?? p.payload?.fill }} aria-hidden="true" />
          <span className="text-muted-foreground">{p.name}</span>
          <span className="ml-auto font-medium">{p.value}{unit}</span>
        </p>
      ))}
    </div>
  );
}

import { Bar, BarChart, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartTooltip } from "@/components/shared/chartParts";
import { formatNumber } from "@/utils/format";

const THIS = "var(--chart-2)";
const OTHER = "var(--chart-5)";

function Legend({ items }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span className="size-3 rounded-sm" style={{ background: i.color }} aria-hidden="true" />
          <span className="text-muted-foreground">{i.label}</span>
          <span className="font-medium tabular-nums">{i.value}</span>
        </li>
      ))}
    </ul>
  );
}

// Donut: this link's clicks vs clicks on all your other links.
export function ShareGauge({ clicks, totalClicks, shortCode }) {
  const others = Math.max(totalClicks - clicks, 0);
  const pct = totalClicks ? Math.round((clicks / totalClicks) * 100) : 0;
  const data = totalClicks
    ? [
        { name: `/${shortCode}`, value: clicks, fill: THIS },
        { name: "Your other links", value: others, fill: OTHER },
      ]
    : [{ name: "No clicks yet", value: 1, fill: "var(--muted)" }];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Where your clicks come from</CardTitle>
        <CardDescription>
          {totalClicks === 0
            ? "None of your links has been clicked yet."
            : others === 0
              ? "This link has every click so far."
              : `This link has ${pct}% of all clicks on your links.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="relative mx-auto h-48 w-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" innerRadius="66%" outerRadius="100%" paddingAngle={totalClicks && others ? 3 : 0} stroke="none" startAngle={90} endAngle={-270}>
                {data.map((d) => <Cell key={d.name} fill={d.fill} />)}
              </Pie>
              {totalClicks > 0 && <Tooltip content={<ChartTooltip />} />}
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-heading text-4xl font-semibold tabular-nums">{formatNumber(clicks)}</span>
            <span className="text-xs text-muted-foreground">{clicks === 1 ? "click" : "clicks"}</span>
          </div>
        </div>
        <Legend
          items={[
            { label: `/${shortCode}`, value: formatNumber(clicks), color: THIS },
            { label: "Your other links", value: formatNumber(others), color: OTHER },
          ]}
        />
      </CardContent>
    </Card>
  );
}

// Ranked bars with the number on each bar; this link is highlighted.
export function CompareChart({ data, current, rank, linkCount }) {
  const height = Math.max(data.length * 48 + 24, 120);
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Ranking by clicks</CardTitle>
        <CardDescription>
          {linkCount > 1
            ? `/${current} is #${rank} of your ${linkCount} links.`
            : "Create more links to compare them here."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barCategoryGap={10}>
            <XAxis type="number" hide domain={[0, (max) => Math.max(max, 1)]} />
            <YAxis
              type="category"
              dataKey="name"
              width={96}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--foreground)", fontSize: 13 }}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
            <Bar dataKey="clicks" name="Clicks" radius={6} barSize={24} background={{ fill: "var(--muted)", radius: 6 }} minPointSize={3}>
              {data.map((d) => <Cell key={d.name} fill={d.shortCode === current ? THIS : OTHER} />)}
              <LabelList dataKey="clicks" position="right" fill="var(--foreground)" fontSize={13} fontWeight={600} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <Legend
          items={[
            { label: "This link", value: "", color: THIS },
            { label: "Other links", value: "", color: OTHER },
          ]}
        />
      </CardContent>
    </Card>
  );
}

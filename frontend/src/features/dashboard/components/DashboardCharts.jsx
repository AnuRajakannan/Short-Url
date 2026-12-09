import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { axisProps, ChartTooltip, gridProps } from "@/components/shared/chartParts";
import { formatNumber } from "@/utils/format";

function Empty({ children }) {
  return <p className="flex h-56 items-center justify-center text-center text-sm text-muted-foreground">{children}</p>;
}

export function GrowthChart({ data, createdInRange }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your link library</CardTitle>
        <CardDescription>
          {createdInRange} new {createdInRange === 1 ? "link" : "links"} in the last 30 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="growth" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.45} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={32} />
            <YAxis {...axisProps} allowDecimals={false} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border)" }} />
            <Area type="monotone" dataKey="total" name="Total links" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#growth)" />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

export function TopLinksChart({ data }) {
  const navigate = useNavigate();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top links by clicks</CardTitle>
        <CardDescription>Select a bar to open that link</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <Empty>No clicks yet. Share a short link and the leaders show up here.</Empty>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid {...gridProps} horizontal={false} vertical />
              <XAxis type="number" {...axisProps} allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={84} {...axisProps} tick={{ fill: "var(--foreground)", fontSize: 12 }} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
              <Bar
                dataKey="clicks"
                name="Clicks"
                radius={[0, 6, 6, 0]}
                barSize={18}
                onClick={(d) => navigate(`/urls/${encodeURIComponent(d.shortCode)}/stats`)}
                style={{ cursor: "pointer" }}
              >
                {data.map((_, i) => (
                  <Cell key={i} fill={i === 0 ? "var(--chart-2)" : "var(--chart-1)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function EngagementChart({ clicked, unclicked, totalLinks }) {
  const data = [
    { name: "Clicked", value: clicked, fill: "var(--chart-1)" },
    { name: "Never clicked", value: unclicked, fill: "var(--chart-5)" },
  ];
  const pct = totalLinks ? Math.round((clicked / totalLinks) * 100) : 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Link engagement</CardTitle>
        <CardDescription>How many of your links have been used</CardDescription>
      </CardHeader>
      <CardContent>
        {totalLinks === 0 ? (
          <Empty>Create a link to see engagement.</Empty>
        ) : (
          <div className="flex items-center gap-4">
            <div className="relative h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data} dataKey="value" innerRadius="68%" outerRadius="100%" paddingAngle={2} stroke="none" startAngle={90} endAngle={-270}>
                    {data.map((d) => <Cell key={d.name} fill={d.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-heading text-3xl font-semibold tabular-nums">{pct}%</span>
                <span className="text-xs text-muted-foreground">clicked</span>
              </div>
            </div>
            <ul className="space-y-2 text-sm">
              {data.map((d) => (
                <li key={d.name} className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full" style={{ background: d.fill }} aria-hidden="true" />
                  <span className="text-muted-foreground">{d.name}</span>
                  <span className="ml-1 font-medium tabular-nums">{formatNumber(d.value)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

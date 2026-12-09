import { Activity, Link2, MousePointerClick, TrendingUp } from "lucide-react";
import { useMemo } from "react";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import {
  EngagementChart,
  GrowthChart,
  TopLinksChart,
} from "@/features/dashboard/components/DashboardCharts";
import RecentUrls from "@/features/dashboard/components/RecentUrls";
import Shortcuts from "@/features/dashboard/components/Shortcuts";
import { summarize } from "@/features/dashboard/summarize";
import { useUrlsQuery } from "@/features/urls/hooks/useUrlsQuery";
import { formatNumber } from "@/utils/format";

export default function DashboardPage() {
  // The API caps a page at 100 rows: charts use your 100 newest links.
  const { data, isPending, isError, error, refetch } = useUrlsQuery({
    page: 1,
    limit: 100,
    search: "",
  });

  const stats = useMemo(() => summarize(data?.urls), [data]);
  const total = data?.pagination.total ?? 0;
  const capped = total > 100;

  return (
    <>
      <PageHeader
        title="Welcome back"
        description={
          capped
            ? `Charts use your 100 newest of ${formatNumber(total)} links.`
            : "See how your links are doing and create new ones."
        }
      />

      {data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Link2} label="Short URLs" value={formatNumber(total)} />
          <StatCard tone="amber" icon={MousePointerClick} label="Total clicks" value={formatNumber(stats.totalClicks)} />
          <StatCard
            tone="indigo"
            icon={TrendingUp}
            label="Average per link"
            value={stats.avgClicks.toFixed(1)}
            hint="Clicks divided by links"
          />
          <StatCard
            tone="coral"
            icon={Activity}
            label="Active this week"
            value={formatNumber(stats.activeThisWeek)}
            hint="Links clicked in the last 7 days"
          />
        </div>
      )}

      {data && (
        <div className="mb-6 grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <GrowthChart data={stats.created} createdInRange={stats.createdInRange} />
          </div>
          <div className="lg:col-span-2">
            <EngagementChart clicked={stats.clicked} unclicked={stats.unclicked} totalLinks={stats.totalLinks} />
          </div>
          <div className="lg:col-span-5">
            <TopLinksChart data={stats.top} />
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
        <div className="lg:col-span-2 [&>[data-slot=card]]:h-full">
          <RecentUrls
            urls={(data?.urls ?? []).slice(0, 5)}
            isPending={isPending}
            isError={isError}
            error={error}
            onRetry={refetch}
          />
        </div>
        <div className="[&>[data-slot=card]]:h-full">
          <Shortcuts />
        </div>
      </div>
    </>
  );
}

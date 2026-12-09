import { CalendarPlus, ChevronLeft, MousePointerClick, RefreshCw, Clock } from "lucide-react";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ErrorState from "@/components/shared/ErrorState";
import PageHeader from "@/components/shared/PageHeader";
import PageSkeleton from "@/components/shared/PageSkeleton";
import StatCard from "@/components/shared/StatCard";
import { CompareChart, ShareGauge } from "@/features/analytics/components/LinkCharts";
import { useUrlsQuery } from "@/features/urls/hooks/useUrlsQuery";
import { useUrlStatsQuery } from "@/features/analytics/hooks/useUrlStatsQuery";
import { formatDate, formatNumber, formatTime } from "@/utils/format";
import NotFoundPage from "./NotFoundPage";

export default function UrlAnalyticsPage() {
  const { shortCode } = useParams();
  const { data: stats, isPending, isError, error, refetch, isFetching } =
    useUrlStatsQuery(shortCode);

  // Same cached request as the dashboard (100 newest links) feeds the comparison.
  const { data: list } = useUrlsQuery({ page: 1, limit: 100, search: "" });
  const comparison = useMemo(() => {
    const urls = list?.urls ?? [];
    const totalClicks = urls.reduce((n, u) => n + u.accessCount, 0);
    const best = [...urls].sort((a, b) => b.accessCount - a.accessCount).slice(0, 5);
    if (!best.some((u) => u.shortCode === shortCode) && stats) {
      best.splice(4, 1, { shortCode, accessCount: stats.accessCount });
    }
    const mine = stats?.accessCount ?? 0;
    const rank = 1 + urls.filter((u) => u.shortCode !== shortCode && u.accessCount > mine).length;
    return {
      rank,
      linkCount: Math.max(list?.pagination.total ?? 0, 1),
      totalClicks: Math.max(totalClicks, mine),
      bars: best.map((u) => ({ name: `/${u.shortCode}`, shortCode: u.shortCode, clicks: u.accessCount })),
    };
  }, [list, shortCode, stats]);

  if (isPending) return <PageSkeleton />;

  if (isError) {
    return error.status === 404 ? (
      <NotFoundPage
        title="Short URL not found"
        description={`There is no short URL with the code “${shortCode}”.`}
      />
    ) : (
      <ErrorState title="Could not load analytics" message={error.message} onRetry={refetch} />
    );
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
        <Link to={`/urls/${encodeURIComponent(stats.shortCode)}`}>
          <ChevronLeft aria-hidden="true" /> Back to details
        </Link>
      </Button>

      <PageHeader
        title={`Analytics for /${stats.shortCode}`}
        description={stats.url}
        actions={
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={isFetching ? "animate-spin" : undefined} aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={MousePointerClick}
          label="Total clicks"
          value={formatNumber(stats.accessCount)}
          hint="Each redirect through the short link counts once."
        />
        <StatCard
          tone="amber"
          icon={MousePointerClick}
          label="Last clicked"
          value={stats.lastAccessedAt ? formatDate(stats.lastAccessedAt) : "Never"}
          hint={stats.lastAccessedAt ? formatTime(stats.lastAccessedAt) : "No one has clicked it yet"}
        />
        <StatCard
          icon={CalendarPlus}
          label="Created"
          value={formatDate(stats.createdAt)}
          hint={formatTime(stats.createdAt)}
        />
        <StatCard
          icon={Clock}
          label="Last edited"
          value={formatDate(stats.updatedAt)}
          hint={`${formatTime(stats.updatedAt)}, when the destination last changed`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <ShareGauge shortCode={stats.shortCode} clicks={stats.accessCount} totalClicks={comparison.totalClicks} />
        </div>
        <div className="lg:col-span-3">
          <CompareChart data={comparison.bars} current={shortCode} rank={comparison.rank} linkCount={comparison.linkCount} />
        </div>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        Click history over time, locations and devices are not recorded yet.
      </p>
    </>
  );
}

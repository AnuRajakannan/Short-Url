import { Link2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import CopyButton from "@/components/shared/CopyButton";
import EmptyState from "@/components/shared/EmptyState";
import ErrorState from "@/components/shared/ErrorState";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { displayUrl, formatDate, formatNumber } from "@/utils/format";

function RecentUrlsSkeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading recent URLs" className="divide-y">
      {Array.from({ length: 5 }, (_, i) => (
        <li key={i} className="flex items-center gap-3 py-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
          <Skeleton className="h-4 w-10" />
        </li>
      ))}
    </ul>
  );
}

export default function RecentUrls({ urls, isPending, isError, error, onRetry }) {
  let body;
  if (isPending) {
    body = <RecentUrlsSkeleton />;
  } else if (isError) {
    body = <ErrorState title="Could not load recent URLs" message={error.message} onRetry={onRetry} />;
  } else if (urls.length === 0) {
    body = (
      <EmptyState
        icon={Link2}
        title="No short URLs yet"
        description="Create your first one with the form and it will appear here."
        action={
          <Button asChild>
            <Link to="/urls/create"><Plus aria-hidden="true" /> Create URL</Link>
          </Button>
        }
      />
    );
  } else {
    body = (
      <ul className="divide-y">
        {urls.map((url) => (
          <li key={url.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <Link
                to={`/urls/${encodeURIComponent(url.shortCode)}`}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                /{url.shortCode}
              </Link>
              <p className="truncate text-sm text-muted-foreground" title={url.url}>
                {displayUrl(url.url)}
              </p>
            </div>
            <div className="hidden text-right text-xs text-muted-foreground sm:block">
              <p className="tabular-nums">
                <span className="font-medium text-foreground">{formatNumber(url.accessCount)}</span>{" "}
                {url.accessCount === 1 ? "click" : "clicks"}
              </p>
              <p>{formatDate(url.createdAt)}</p>
            </div>
            <CopyButton value={url.shortUrl} label={`Copy short URL for ${url.shortCode}`} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent URLs</CardTitle>
        <CardAction>
          <Button asChild variant="ghost" size="sm">
            <Link to="/urls">View all</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}

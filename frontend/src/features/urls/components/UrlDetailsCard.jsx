import { ExternalLink } from "lucide-react";
import CopyButton from "@/components/shared/CopyButton";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime, formatNumber } from "@/utils/format";

function Row({ label, children }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm">{children}</dd>
    </div>
  );
}

export default function UrlDetailsCard({ url }) {
  return (
    <Card>
      <CardContent>
        <dl className="divide-y">
          <Row label="Short URL">
            <div className="flex items-center gap-1">
              <a
                href={url.shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="truncate font-medium text-primary underline-offset-4 hover:underline"
                title="Opening the short link counts as a visit"
              >
                {url.shortUrl}
              </a>
              <CopyButton value={url.shortUrl} label="Copy short URL" />
            </div>
          </Row>
          <Row label="Original URL">
            <div className="flex items-center gap-1">
              <a
                href={url.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-w-0 items-center gap-1 underline-offset-4 hover:underline"
              >
                <span className="truncate">{url.url}</span>
                <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </a>
              <CopyButton value={url.url} label="Copy original URL" />
            </div>
          </Row>
          <Row label="Short code">
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              {url.shortCode}
            </code>
          </Row>
          <Row label="Total clicks">
            <span className="tabular-nums">{formatNumber(url.accessCount)}</span>
          </Row>
          <Row label="Last clicked">
            {url.lastAccessedAt ? formatDateTime(url.lastAccessedAt) : "Never"}
          </Row>
          <Row label="Created">{formatDateTime(url.createdAt)}</Row>
          <Row label="Last edited">{formatDateTime(url.updatedAt)}</Row>
        </dl>
      </CardContent>
    </Card>
  );
}

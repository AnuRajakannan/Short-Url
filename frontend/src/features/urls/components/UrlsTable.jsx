import { Link, useNavigate } from "react-router-dom";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import CopyButton from "@/components/shared/CopyButton";
import { formatDate, formatNumber, splitUrl } from "@/utils/format";
import UrlRowActions from "./UrlRowActions";
import UrlsTableSkeleton from "./UrlsTableSkeleton";

// Round-robin of theme chart colours, picked from the host so a site keeps its colour.
const TINTS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const tintFor = (host) => TINTS[[...host].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];

function SiteAvatar({ host }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-lg font-heading text-sm font-semibold uppercase text-foreground"
      style={{ background: `color-mix(in oklch, ${tintFor(host)} 28%, transparent)` }}
    >
      {host.charAt(0)}
    </span>
  );
}

export default function UrlsTable({ urls, isLoading, onDelete }) {
  const navigate = useNavigate();

  // Whole row opens the details page, except clicks on links/buttons inside it.
  // Portaled menus bubble through React but are not DOM children, so they are skipped too.
  const openRow = (event, shortCode) => {
    if (!event.currentTarget.contains(event.target)) return;
    if (event.target.closest("a, button, [role=menuitem]")) return;
    if (window.getSelection()?.toString()) return; // user is selecting text
    navigate(`/urls/${encodeURIComponent(shortCode)}`);
  };

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50 hover:bg-muted/50">
            <TableHead className="pl-4">Link</TableHead>
            <TableHead className="hidden lg:table-cell">Destination</TableHead>
            <TableHead className="w-40">Clicks</TableHead>
            <TableHead className="hidden md:table-cell">Created</TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <UrlsTableSkeleton />
          ) : (
            urls.map((url) => {
              const { host, path } = splitUrl(url.url);
              const shortHost = url.shortUrl.replace(/^https?:\/\//, "");
              return (
                <TableRow
                  key={url.id}
                  className="group cursor-pointer"
                  onClick={(event) => openRow(event, url.shortCode)}
                >
                  <TableCell className="pl-4">
                    <div className="flex items-center gap-3">
                      <SiteAvatar host={host} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-0.5">
                          <Link
                            to={`/urls/${encodeURIComponent(url.shortCode)}`}
                            className="font-medium text-primary underline-offset-4 hover:underline"
                          >
                            /{url.shortCode}
                          </Link>
                          <CopyButton
                            value={url.shortUrl}
                            label={`Copy short URL for ${url.shortCode}`}
                          />
                        </div>
                        <p className="max-w-[14rem] truncate text-xs text-muted-foreground" title={url.shortUrl}>
                          {shortHost}
                        </p>
                        {/* On small screens the destination moves under the link */}
                        <p className="max-w-[14rem] truncate text-xs text-muted-foreground lg:hidden" title={url.url}>
                          → {host}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="hidden max-w-xs lg:table-cell xl:max-w-md">
                    <p className="truncate text-sm" title={url.url}>
                      <span className="font-medium">{host}</span>
                      <span className="text-muted-foreground">{path}</span>
                    </p>
                  </TableCell>

                  <TableCell>
                    <span className="font-medium tabular-nums">{formatNumber(url.accessCount)}</span>
                  </TableCell>

                  <TableCell className="hidden whitespace-nowrap md:table-cell">
                    <p className="text-sm">{formatDate(url.createdAt)}</p>
                  </TableCell>

                  <TableCell>
                    <UrlRowActions url={url} onDelete={onDelete} />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

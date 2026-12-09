import { CircleCheck, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import CopyButton from "@/components/shared/CopyButton";
import { displayUrl } from "@/utils/format";

export default function CreatedUrlCard({ url, onCreateAnother }) {
  return (
    <div
      role="status"
      className="rounded-xl border border-primary/20 bg-primary/5 p-5"
    >
      <div className="flex items-center gap-2 text-sm font-medium text-primary">
        <CircleCheck className="size-4" aria-hidden="true" />
        Your short URL is ready
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
        <a
          href={url.shortUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-w-0 flex-1 truncate font-medium underline-offset-4 hover:underline"
        >
          {url.shortUrl}
        </a>
        <CopyButton value={url.shortUrl} label="Copy short URL" variant="outline" />
      </div>

      <p className="mt-2 truncate text-sm text-muted-foreground" title={url.url}>
        Redirects to {displayUrl(url.url)}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link to={`/urls/${encodeURIComponent(url.shortCode)}`}>
            View details
          </Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={url.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" /> Open original
          </a>
        </Button>
        <Button variant="ghost" size="sm" onClick={onCreateAnother}>
          Create another
        </Button>
      </div>
    </div>
  );
}

import { ExternalLink, Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function UrlRowActions({ url, onDelete }) {
  const base = `/urls/${encodeURIComponent(url.shortCode)}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Actions for ${url.shortCode}`}
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to={base}>
            <Eye aria-hidden="true" /> View details
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`${base}/edit`}>
            <Pencil aria-hidden="true" /> Edit
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          {/* Opens the ORIGINAL url: opening the short url would bump accessCount. */}
          <a href={url.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" /> Open original
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(url)}>
          <Trash2 aria-hidden="true" /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

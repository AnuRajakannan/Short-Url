import { useState } from "react";
import { BarChart3, ChevronLeft, Pencil, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import ErrorState from "@/components/shared/ErrorState";
import PageHeader from "@/components/shared/PageHeader";
import PageSkeleton from "@/components/shared/PageSkeleton";
import UrlDetailsCard from "@/features/urls/components/UrlDetailsCard";
import { useDeleteUrl } from "@/features/urls/hooks/useDeleteUrl";
import { useUrlQuery } from "@/features/urls/hooks/useUrlQuery";
import NotFoundPage from "./NotFoundPage";

export default function UrlDetailsPage() {
  const { shortCode } = useParams();
  const navigate = useNavigate();
  const { data: url, isPending, isError, error, refetch } = useUrlQuery(shortCode);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleteMutation = useDeleteUrl({ onSuccess: () => navigate("/urls") });

  if (isPending) return <PageSkeleton />;

  if (isError) {
    return error.status === 404 ? (
      <NotFoundPage
        title="Short URL not found"
        description={`There is no short URL with the code “${shortCode}”. It may have been deleted.`}
      />
    ) : (
      <ErrorState title="Could not load this URL" message={error.message} onRetry={refetch} />
    );
  }

  const base = `/urls/${encodeURIComponent(url.shortCode)}`;

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
        <Link to="/urls"><ChevronLeft aria-hidden="true" /> All URLs</Link>
      </Button>

      <PageHeader
        title={`/${url.shortCode}`}
        description="Details for this short link."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to={`${base}/stats`}><BarChart3 aria-hidden="true" /> Analytics</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to={`${base}/edit`}><Pencil aria-hidden="true" /> Edit</Link>
            </Button>
            <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
              <Trash2 aria-hidden="true" /> Delete
            </Button>
          </>
        }
      />

      <UrlDetailsCard url={url} />

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this short URL?"
        description={`/${url.shortCode} will stop redirecting immediately. This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(url.shortCode)}
      />
    </>
  );
}

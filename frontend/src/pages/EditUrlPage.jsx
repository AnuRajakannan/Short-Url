import { ChevronLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import ErrorState from "@/components/shared/ErrorState";
import PageHeader from "@/components/shared/PageHeader";
import PageSkeleton from "@/components/shared/PageSkeleton";
import EditUrlForm from "@/features/urls/components/EditUrlForm";
import { useUrlQuery } from "@/features/urls/hooks/useUrlQuery";
import NotFoundPage from "./NotFoundPage";

export default function EditUrlPage() {
  const { shortCode } = useParams();
  const navigate = useNavigate();
  const { data: url, isPending, isError, error, refetch } = useUrlQuery(shortCode);

  if (isPending) return <PageSkeleton />;

  if (isError) {
    return error.status === 404 ? (
      <NotFoundPage
        title="Short URL not found"
        description={`There is no short URL with the code “${shortCode}”.`}
      />
    ) : (
      <ErrorState title="Could not load this URL" message={error.message} onRetry={refetch} />
    );
  }

  const detailsPath = `/urls/${encodeURIComponent(url.shortCode)}`;

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
        <Link to={detailsPath}><ChevronLeft aria-hidden="true" /> Back to details</Link>
      </Button>

      <PageHeader title={`Edit /${url.shortCode}`} description="Change where this short link points." />

      <div className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Destination</CardTitle>
            <CardDescription>Only http and https links are supported.</CardDescription>
          </CardHeader>
          <CardContent>
            {/* key resets the form if the user navigates between two edit pages */}
            <EditUrlForm key={url.shortCode} url={url} onSaved={() => navigate(detailsPath)} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

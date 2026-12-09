import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Link2, Plus, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import EmptyState from "@/components/shared/EmptyState";
import ErrorState from "@/components/shared/ErrorState";
import PageHeader from "@/components/shared/PageHeader";
import Pagination from "@/components/shared/Pagination";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import UrlsSearch from "@/features/urls/components/UrlsSearch";
import UrlsTable from "@/features/urls/components/UrlsTable";
import { useDeleteUrl } from "@/features/urls/hooks/useDeleteUrl";
import { useUrlsQuery } from "@/features/urls/hooks/useUrlsQuery";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

export default function UrlsPage() {
  // page + search live in the URL, so refresh / back button / sharing all work.
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const search = searchParams.get("search") ?? "";

  // The input needs its own state so typing feels instant; the URL param only
  // updates after the user pauses typing.
  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebouncedValue(searchInput.trim());

  useEffect(() => {
    if (debouncedSearch === search) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (debouncedSearch) next.set("search", debouncedSearch);
        else next.delete("search");
        next.delete("page"); // new search → back to page 1
        return next;
      },
      { replace: true }
    );
  }, [debouncedSearch, search, setSearchParams]);

  const setPage = (nextPage) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage <= 1) next.delete("page");
      else next.set("page", String(nextPage));
      return next;
    });

  const { data, isPending, isError, error, refetch, isPlaceholderData } =
    useUrlsQuery({ page, limit: DEFAULT_PAGE_SIZE, search });

  const [urlToDelete, setUrlToDelete] = useState(null);
  const deleteMutation = useDeleteUrl({
    onSuccess: () => {
      setUrlToDelete(null);
      // Deleted the last row of a later page → step back one page.
      if (data?.urls.length === 1 && page > 1) setPage(page - 1);
    },
  });

  const urls = data?.urls ?? [];
  const pagination = data?.pagination;
  const hasFilter = Boolean(search);

  let content;
  if (isError) {
    content = (
      <ErrorState
        title="Could not load URLs"
        message={error.message}
        onRetry={refetch}
      />
    );
  } else if (!isPending && urls.length === 0) {
    content = hasFilter ? (
      <EmptyState
        icon={SearchX}
        title="No matching URLs"
        description={`Nothing matches “${search}”. Try a different search term.`}
        action={
          <Button variant="outline" onClick={() => setSearchInput("")}>
            Clear search
          </Button>
        }
      />
    ) : page > 1 ? (
      <EmptyState
        icon={Link2}
        title="This page is empty"
        action={<Button variant="outline" onClick={() => setPage(1)}>Go to first page</Button>}
      />
    ) : (
      <EmptyState
        icon={Link2}
        title="No short URLs yet"
        description="Create your first short URL and it will show up here."
        action={
          <Button asChild>
            <Link to="/urls/create"><Plus aria-hidden="true" /> Create URL</Link>
          </Button>
        }
      />
    );
  } else {
    content = (
      <div className={isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
        <UrlsTable
          urls={urls}
          isLoading={isPending}
          onDelete={setUrlToDelete}
        />
        {pagination && (
          <Pagination
            page={pagination.page}
            limit={pagination.limit}
            total={pagination.total}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            disabled={isPlaceholderData}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="All URLs"
        description="Search, copy, edit and delete your short links."
        actions={
          <Button asChild>
            <Link to="/urls/create"><Plus aria-hidden="true" /> New URL</Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <UrlsSearch value={searchInput} onChange={setSearchInput} />
        {pagination && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {hasFilter
              ? `${pagination.total} ${pagination.total === 1 ? "match" : "matches"} for “${search}”`
              : `${pagination.total} ${pagination.total === 1 ? "link" : "links"} in total`}
          </p>
        )}
      </div>

      {content}

      <ConfirmDialog
        open={Boolean(urlToDelete)}
        onOpenChange={(open) => !open && setUrlToDelete(null)}
        title="Delete this short URL?"
        description={
          urlToDelete
            ? `/${urlToDelete.shortCode} will stop redirecting immediately. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(urlToDelete.shortCode)}
      />
    </>
  );
}

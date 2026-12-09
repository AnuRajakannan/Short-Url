import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import ErrorState from "@/components/shared/ErrorState";
import { useCurrentUser } from "../hooks/useAuth";

export function FullPageSpinner() {
  return (
    <div role="status" className="flex min-h-svh items-center justify-center">
      <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Loading" />
    </div>
  );
}

// Renders child routes only for a logged-in user.
export default function ProtectedRoute() {
  const { data: user, isPending, isError, error, refetch } = useCurrentUser();
  const location = useLocation();

  if (isPending) return <FullPageSpinner />;

  if (isError) {
    return (
      <div className="mx-auto max-w-md pt-24">
        <ErrorState title="Cannot reach the server" message={error.message} onRetry={refetch} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}

// Login / register pages: bounce logged-in users to the dashboard.
export function GuestRoute() {
  const { data: user, isPending } = useCurrentUser();

  if (isPending) return <FullPageSpinner />;
  if (user) return <Navigate to="/" replace />;

  return <Outlet />;
}

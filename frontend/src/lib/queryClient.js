import { QueryClient } from "@tanstack/react-query";

// The backend allows only 100 requests / 15 min per IP on /shorten*, so we
// cache aggressively and never refetch on focus/reconnect.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: (failureCount, error) =>
        // Never retry client errors or rate limits; retry network/5xx once.
        failureCount < 1 && (error?.status === 0 || error?.status >= 500),
    },
  },
});

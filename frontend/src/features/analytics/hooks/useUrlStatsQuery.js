import { useQuery } from "@tanstack/react-query";
import { getUrlStats } from "@/services/urlService";
import { urlKeys } from "@/features/urls/queryKeys";

export function useUrlStatsQuery(shortCode) {
  return useQuery({
    queryKey: urlKeys.stats(shortCode),
    queryFn: () => getUrlStats(shortCode),
    // Click counts change from outside the app, so keep this fresher than lists.
    staleTime: 15 * 1000,
  });
}

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getUrls } from "@/services/urlService";
import { urlKeys } from "../queryKeys";

export function useUrlsQuery({ page, limit, search }) {
  return useQuery({
    queryKey: urlKeys.list({ page, limit, search }),
    queryFn: () => getUrls({ page, limit, search }),
    // Keep showing the old page while the next one loads (no flicker).
    placeholderData: keepPreviousData,
  });
}

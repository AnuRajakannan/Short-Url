import { useQuery } from "@tanstack/react-query";
import { getUrl } from "@/services/urlService";
import { urlKeys } from "../queryKeys";

export function useUrlQuery(shortCode) {
  return useQuery({
    queryKey: urlKeys.detail(shortCode),
    queryFn: () => getUrl(shortCode),
  });
}

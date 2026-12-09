import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateUrl } from "@/services/urlService";
import { urlKeys } from "../queryKeys";

export function useUpdateUrl(shortCode) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (url) => updateUrl(shortCode, url),
    onSuccess: (updated) => {
      // PUT returns the row WITHOUT `shortUrl`, so merge into the cached detail
      // instead of replacing it (replacing would lose shortUrl).
      queryClient.setQueryData(urlKeys.detail(shortCode), (old) => ({
        ...old,
        ...updated,
      }));
      queryClient.setQueryData(urlKeys.stats(shortCode), (old) =>
        old ? { ...old, ...updated } : old
      );
      queryClient.invalidateQueries({ queryKey: [...urlKeys.all, "list"] });
    },
  });
}

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createUrl } from "@/services/urlService";
import { urlKeys } from "../queryKeys";

export function useCreateUrl() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createUrl,
    onSuccess: (created) => {
      // The list is now stale: mark it so the next visit refetches.
      queryClient.invalidateQueries({ queryKey: [...urlKeys.all, "list"] });
      // The POST response is a full URL object, so seed the detail cache and
      // save one rate-limited request when the user opens the details page.
      queryClient.setQueryData(urlKeys.detail(created.shortCode), created);
    },
  });
}

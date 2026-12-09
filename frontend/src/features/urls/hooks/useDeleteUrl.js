import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deleteUrl } from "@/services/urlService";
import { urlKeys } from "../queryKeys";

export function useDeleteUrl({ onSuccess } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteUrl,
    onSuccess: (_data, shortCode) => {
      toast.success(`Deleted /${shortCode}`);
      // Let the caller leave the page first (e.g. navigate away from the
      // details page) so no mounted component re-requests the deleted URL.
      onSuccess?.(shortCode);
      queryClient.removeQueries({ queryKey: urlKeys.detail(shortCode) });
      queryClient.removeQueries({ queryKey: urlKeys.stats(shortCode) });
      queryClient.invalidateQueries({ queryKey: [...urlKeys.all, "list"] });
    },
    onError: (error) => {
      // 404 means it was already deleted elsewhere: the list refresh fixes the UI.
      toast.error(error.message);
    },
  });
}

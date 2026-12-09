import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "@/services/authService";
import { authKeys } from "../queryKeys";

// The logged-in user (or null). Cached for the whole session: we only refetch
// when something tells us the session changed (login, logout, a 401).
export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: getCurrentUser,
    staleTime: Infinity,
    retry: false,
  });
}

function useSessionStart(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (user) => {
      // A different user may have used this browser before: drop their data.
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, user);
    },
  });
}

export const useLogin = () => useSessionStart(loginUser);
export const useRegister = () => useSessionStart(registerUser);

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logoutUser,
    // Even if the request fails the user wants out: clear local state anyway.
    onSettled: () => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me, null);
    },
  });
}

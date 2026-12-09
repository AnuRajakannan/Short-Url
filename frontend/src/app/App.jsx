import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { authKeys } from "@/features/auth/queryKeys";
import { queryClient } from "@/lib/queryClient";
import { setUnauthorizedHandler } from "@/services/api";
import { ThemeProvider } from "@/lib/theme";
import { router } from "./router";

// Refresh token rejected while using the app: forget the user; ProtectedRoute
// then redirects to /login on the next render.
setUnauthorizedHandler(() => queryClient.setQueryData(authKeys.me, null));

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={200}>
          <RouterProvider router={router} />
          <Toaster richColors position="top-right" />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

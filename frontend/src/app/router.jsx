import { createBrowserRouter } from "react-router-dom";
import ProtectedRoute, { GuestRoute } from "@/features/auth/components/ProtectedRoute";
import DashboardLayout from "@/layouts/DashboardLayout";

// Pages load on demand (separate chunks) so first paint ships less JavaScript.
const page = (loader) => async () => ({ Component: (await loader()).default });

// React Router ranks static segments ("/urls/create") above dynamic ones
// ("/urls/:shortCode"), so route order does not matter.
export const router = createBrowserRouter([
  // Logged-out visitors only (logged-in users are sent to the dashboard)
  {
    element: <GuestRoute />,
    children: [
      { path: "/login", lazy: page(() => import("@/pages/LoginPage")) },
      { path: "/register", lazy: page(() => import("@/pages/RegisterPage")) },
    ],
  },
  // Logged-in users only; everything renders inside the dashboard layout
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: "/", lazy: page(() => import("@/pages/DashboardPage")) },
          { path: "/urls", lazy: page(() => import("@/pages/UrlsPage")) },
          { path: "/urls/create", lazy: page(() => import("@/pages/CreateUrlPage")) },
          { path: "/urls/:shortCode", lazy: page(() => import("@/pages/UrlDetailsPage")) },
          { path: "/urls/:shortCode/stats", lazy: page(() => import("@/pages/UrlAnalyticsPage")) },
          { path: "/urls/:shortCode/edit", lazy: page(() => import("@/pages/EditUrlPage")) },
          { path: "*", lazy: page(() => import("@/pages/NotFoundPage")) },
        ],
      },
    ],
  },
]);

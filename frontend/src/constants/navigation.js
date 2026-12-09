import { LayoutDashboard, Link2, Plus } from "lucide-react";

// `isActive` is custom because "/urls" must stay highlighted on
// "/urls/:shortCode" pages but not on "/urls/create".
export const NAV_ITEMS = [
  {
    label: "Dashboard",
    to: "/",
    icon: LayoutDashboard,
    isActive: (pathname) => pathname === "/",
  },
  {
    label: "All URLs",
    to: "/urls",
    icon: Link2,
    isActive: (pathname) =>
      pathname === "/urls" ||
      (pathname.startsWith("/urls/") && pathname !== "/urls/create"),
  },
  {
    label: "Create URL",
    to: "/urls/create",
    icon: Plus,
    isActive: (pathname) => pathname === "/urls/create",
  },
];

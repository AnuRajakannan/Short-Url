import { Outlet } from "react-router-dom";
import Logo from "@/components/shared/Logo";
import SidebarNav from "./SidebarNav";
import Topbar from "./Topbar";

export default function DashboardLayout() {
  return (
    <div className="min-h-svh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-6 border-r bg-sidebar p-4 lg:flex">
        <div className="px-1 pt-1">
          <Logo />
        </div>
        <SidebarNav />
      </aside>

      <div className="lg:pl-60">
        <Topbar />
        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

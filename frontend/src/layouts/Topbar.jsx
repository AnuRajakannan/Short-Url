import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Logo from "@/components/shared/Logo";
import ThemeToggle from "@/components/shared/ThemeToggle";
import MobileNav from "./MobileNav";
import UserMenu from "./UserMenu";

export default function Topbar() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60 sm:px-6">
      <MobileNav />
      <div className="lg:hidden">
        <Logo />
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button asChild size="sm" className="mr-1">
          <Link to="/urls/create">
            <Plus aria-hidden="true" />
            New URL
          </Link>
        </Button>
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}

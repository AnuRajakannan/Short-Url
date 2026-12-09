import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFoundPage({
  title = "Page not found",
  description = "The page you are looking for does not exist or has been moved.",
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="mb-5 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Compass className="size-6" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-primary">404</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
      <div className="mt-6 flex gap-2">
        <Button asChild>
          <Link to="/"><ArrowLeft aria-hidden="true" /> Back to dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/urls">All URLs</Link>
        </Button>
      </div>
    </div>
  );
}

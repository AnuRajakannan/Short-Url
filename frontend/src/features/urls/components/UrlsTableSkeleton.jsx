import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

export default function UrlsTableSkeleton({ rows = 5 }) {
  return Array.from({ length: rows }, (_, i) => (
    <TableRow key={i}>
      <TableCell className="pl-4">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-56 max-w-full" /></TableCell>
      <TableCell>
        <Skeleton className="h-4 w-20" />
        <Skeleton className="mt-2 h-3 w-24" />
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-2 h-3 w-16" />
      </TableCell>
      <TableCell><Skeleton className="ml-auto size-7" /></TableCell>
    </TableRow>
  ));
}

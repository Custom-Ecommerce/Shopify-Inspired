import { LoadingRows } from "@/components/dashboard/shared/LoadingRows";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  message?: string;
  className?: string;
  /**
   * "rows"     — a few skeleton rows (default; for a part of a page that is being fetched).
   * "skeleton" — tiles and table rows (use for a whole page).
   */
  variant?: "rows" | "skeleton";
  /** Number of skeleton rows to render. */
  rows?: number;
}

/**
 * LoadingState — blueprint §2.7 / §4.7. Phase 5: skeletons in place of a spinner and the word "Loading", so the page keeps its shape while the data is on its way.
 */
export function LoadingState({ message = "Loading", className = "", variant = "rows", rows = 5 }: LoadingStateProps) {
  if (variant === "skeleton") {
    return (
      <div role="status" className={cn("flex flex-col gap-3 py-4", className)}>
        <span className="sr-only">{message.replace(/[.…]+$/, "")}…</span>
        {/* Header-shaped skeleton */}
        <Skeleton className="h-8 w-48 rounded-xl" />
        {/* Metric tile row */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        {/* Table-shaped skeletons */}
        <Skeleton className="mt-2 h-10 w-full rounded-2xl" />
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-2xl" style={{ opacity: 1 - i * 0.1 }} />
        ))}
      </div>
    );
  }

  return <LoadingRows label={message} rows={rows} className={cn("py-4", className)} />;
}

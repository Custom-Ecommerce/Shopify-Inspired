import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** What is on its way, drawn as quiet rows the size of what will replace them. Screen readers hear what is loading. */
export function LoadingRows({ label = "Loading", rows = 3, className }: { label?: string; rows?: number; className?: string }) {
  return (
    <div role="status" className={cn("flex w-full flex-col gap-2", className)}>
      <span className="sr-only">{label.replace(/[.…]+$/, "")}…</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={cn("h-9 w-full", index === rows - 1 && rows > 1 && "w-2/3")} />
      ))}
    </div>
  );
}

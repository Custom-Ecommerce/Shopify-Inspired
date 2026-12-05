import { Star } from "lucide-react";
import { cn } from "../lib/cn";

/** Five stars, filled to the nearest half. Read out as "x out of 5". */
export function Stars({ value, size = "sm", className }: { value: number; size?: "sm" | "md" | "lg"; className?: string }) {
  const box = size === "lg" ? "size-5" : size === "md" ? "size-4" : "size-3.5";
  const halves = Math.round(value * 2) / 2;
  return (
    <span role="img" aria-label={value + " out of 5"} className={cn("inline-flex gap-0.5 text-star", className)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} aria-hidden className={cn("relative inline-block", box)}>
          <Star className={cn("absolute inset-0 opacity-35", box)} />
          {halves >= star - 0.5 ? (
            <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: halves >= star ? "100%" : "50%" }}>
              <Star className={cn("fill-current", box)} />
            </span>
          ) : null}
        </span>
      ))}
    </span>
  );
}

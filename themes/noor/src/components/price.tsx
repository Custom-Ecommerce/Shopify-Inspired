import type { Money } from "@markaz/storefront-data";
import { cn } from "../lib/cn";

/** The one price block, money only as the view model formatted it. A reduced price takes the sale colour; the old one is struck and quiet. */
export function Price({ price, compareAt, from = false, size = "card", className }: { price: Money; compareAt?: Money | null; from?: boolean; size?: "card" | "lg" | "small"; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 tabular-nums", className)}>
      <span className={cn(size === "lg" ? "font-heading text-price-lg font-medium n-figures" : size === "small" ? "text-small" : "text-price", compareAt ? "text-sale" : size === "lg" ? "text-foreground" : "text-muted-foreground")}>
        {compareAt ? <span className="sr-only">Now </span> : null}
        {from ? <span className={cn("font-sans text-muted-foreground", size === "lg" ? "text-body" : "text-caption")}>From </span> : null}
        {price.formatted}
      </span>
      {compareAt ? (
        <span className={cn("text-muted-foreground line-through", size === "lg" ? "text-body" : "text-caption")}>
          <span className="sr-only">Was </span>
          {compareAt.formatted}
        </span>
      ) : null}
    </span>
  );
}

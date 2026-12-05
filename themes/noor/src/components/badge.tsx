import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/* Noor shows few badges: a small square label. The meaning is in the words, not only the colour. */
const badge = cva("inline-flex min-h-6 items-center gap-1 px-2 text-caption whitespace-nowrap", {
  variants: {
    tone: {
      sale: "bg-background text-sale",
      soldOut: "bg-foreground text-background",
      low: "bg-background text-warning",
      neutral: "bg-background text-foreground",
      quiet: "bg-secondary text-secondary-foreground",
      success: "bg-success text-success-foreground",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ tone, className, ...props }: ComponentProps<"span"> & VariantProps<typeof badge>) {
  return <span className={cn(badge({ tone }), className)} {...props} />;
}

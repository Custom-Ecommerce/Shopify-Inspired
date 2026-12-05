import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/* One badge shape; the meaning is in the words and the colour together. */
const badge = cva("inline-flex min-h-6 items-center gap-1 rounded-full px-2.5 md:min-h-7 text-caption font-bold whitespace-nowrap", {
  variants: {
    tone: {
      sale: "r-block-1",
      soldOut: "bg-foreground text-background",
      low: "bg-background text-warning shadow-sm",
      neutral: "bg-background text-foreground shadow-sm",
      quiet: "bg-secondary text-secondary-foreground",
      success: "bg-success text-success-foreground",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ tone, className, ...props }: ComponentProps<"span"> & VariantProps<typeof badge>) {
  return <span className={cn(badge({ tone }), className)} {...props} />;
}

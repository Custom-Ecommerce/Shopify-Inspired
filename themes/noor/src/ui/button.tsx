import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/*
 * shadcn/ui Button on Noor's tokens: square, sentence case. One solid button per view; the rest are hair-line outlines or underlined text. States: hover,
 * pressed, keyboard focus (the ring from the base layer), disabled (a quiet surface that still reads) and loading (spinner, aria-busy).
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-none text-button select-none transition-[background-color,color,border-color,opacity] duration-(--duration-base) active:opacity-75 disabled:cursor-not-allowed disabled:active:opacity-100 aria-busy:cursor-progress",
  {
    variants: {
      variant: {
        primary: "border border-primary bg-primary text-primary-foreground hover:bg-primary/88 disabled:border-muted disabled:bg-muted disabled:text-muted-foreground",
        secondary: "border border-secondary bg-secondary text-secondary-foreground hover:border-foreground disabled:text-muted-foreground",
        outline: "border border-input bg-transparent text-foreground hover:border-foreground disabled:border-border disabled:text-muted-foreground",
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground disabled:text-muted-foreground",
        link: "n-link text-foreground disabled:text-muted-foreground",
      },
      size: {
        lg: "min-h-control px-8",
        md: "min-h-11 px-5",
        icon: "size-11",
        bare: "min-h-11 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "lg" },
  },
);

export function Button({ className, variant, size, asChild = false, loading = false, type, disabled, children, ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; loading?: boolean }) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button className={classes} type={type ?? "button"} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

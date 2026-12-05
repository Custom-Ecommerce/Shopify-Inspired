import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

/*
 * shadcn/ui Button on Rang's tokens: pills, sentence case. One filled (primary) button per view; everything else is outline, ghost or link. States: hover, pressed, keyboard
 * focus (the ring from the base layer), disabled (a quiet surface that still reads, not a faded button) and loading (spinner, aria-busy).
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-button select-none transition-[background-color,color,border-color,box-shadow,transform,opacity] duration-(--duration-fast) ease-out-soft active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 aria-busy:cursor-progress",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/88 disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-accent disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground",
        outline: "border border-input bg-background text-foreground hover:border-foreground hover:bg-surface disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground",
        ghost: "text-foreground hover:bg-accent hover:text-accent-foreground disabled:text-muted-foreground",
        link: "rounded-field text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground",
        /* Filled and outlined buttons that sit on a photograph. */
        onMedia: "bg-on-media text-on-media-foreground hover:bg-on-media/90",
        onMediaOutline: "border border-on-media/80 text-on-media hover:bg-on-media/15",
      },
      size: {
        lg: "min-h-control px-7",
        md: "min-h-11 px-5",
        icon: "size-11 rounded-full",
        bare: "min-h-11 px-1",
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

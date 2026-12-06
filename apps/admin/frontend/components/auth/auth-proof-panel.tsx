import { cn } from "@/lib/utils";

/**
 * AuthProofPanel: the left column of the sign-in page, shown on lg screens and wider.
 * Sprint 15 phase 1: plain words only. It used to draw a console with invented numbers, a store approval card and a sync chip.
 */
export function AuthProofPanel({ className }: { className?: string }) {
  return (
    <div className={cn("relative z-10 hidden lg:flex lg:flex-col lg:justify-center lg:gap-3 lg:pr-12", className)}>
      <p className="font-heading text-4xl font-semibold leading-tight tracking-tight text-foreground">
        The platform,
        <br />
        in one console.
      </p>
      <p className="max-w-sm text-sm text-muted-foreground">Review stores and sellers, and set commission and plans.</p>
    </div>
  );
}

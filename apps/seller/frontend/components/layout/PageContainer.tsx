import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { PageVariant } from "@/lib/page-layout";

/**
 * Sprint 15a (round 2): THE page container of the store dashboard. The shell mounts it (components/layout/PageShell.tsx); pages never set their own outer
 * padding, margin or max-width (`pnpm check:page-wrappers` fails if one does).
 *
 *   outer   the gutters, the same for every page and every variant: px-4 sm:px-6 lg:px-8, py-6 lg:py-8. This is what fixes the left edge.
 *   inner   `data-page-content`: the section gap (gap-6) and, for a variant, a MAX WIDTH. It is left-aligned (no mx-auto), so the page heading is at the
 *           same x on every page whatever the screen width.
 */
const OUTER = "flex w-full min-w-0 flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8";
const INNER = "flex w-full min-w-0 flex-1 flex-col gap-6";

export const PAGE_CONTENT_WIDTH: Record<Exclude<PageVariant, "bleed">, string> = {
  default: "max-w-7xl",
  wide: "max-w-screen-2xl",
};

export function PageContainer({ variant = "default", className, children }: { variant?: PageVariant; className?: string; children: ReactNode }) {
  if (variant === "bleed") {
    // The POS counter: no padding and no gap, the full viewport.
    return (
      <div data-page-variant="bleed" className={cn("flex w-full min-w-0 flex-1 flex-col", className)}>
        <div data-page-content className="flex w-full min-w-0 flex-1 flex-col">
          {children}
        </div>
      </div>
    );
  }
  return (
    <div data-page-variant={variant} className={cn(OUTER, className)}>
      <div data-page-content className={cn(INNER, PAGE_CONTENT_WIDTH[variant])}>
        {children}
      </div>
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Actions on the right: the primary one is a default <Button>. */
  children?: ReactNode;
  className?: string;
}

/**
 * The header of a page: the one h1, a short description, actions on the right. It sets no margin of its own: the container's gap spaces it from what follows.
 */
export function PageHeader({ title, description, children, className }: PageHeaderProps) {
  return (
    <div data-page-header className={cn("flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between", className)}>
      <div className="min-w-0 flex-1">
        {/* A title can be a seller's own words (a ticket subject): one long word must wrap, never widen a phone screen. */}
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground [overflow-wrap:anywhere] sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">{description}</p> : null}
      </div>
      {children ? <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2 lg:mt-1">{children}</div> : null}
    </div>
  );
}

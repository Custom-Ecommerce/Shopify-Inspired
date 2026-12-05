import { ChevronRight, ShoppingBag, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { storePaths } from "@markaz/storefront-data";
import { cn } from "../lib/cn";
import { Button } from "../ui/button";

export interface Crumb {
  label: string;
  href?: string;
}

/** Where the shopper is, and the way back. */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const all: Crumb[] = [{ label: "Home", href: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex min-w-0 items-center gap-1 text-small text-muted-foreground">
        {all.map((item, index) => (
          <Fragment key={item.label + index}>
            {index > 0 ? (
              <li aria-hidden>
                <ChevronRight className="size-3.5 rtl:rotate-180" />
              </li>
            ) : null}
            <li className={index === all.length - 1 ? "min-w-0 flex-1 truncate" : "shrink-0"}>
              {item.href ? (
                <Link href={item.href} className="relative inline-flex min-h-11 items-center whitespace-nowrap underline-offset-4 after:absolute after:inset-y-0 after:-inset-x-2.5 hover:text-foreground hover:underline">
                  <span dir="auto" className="inline-block max-w-32 truncate align-bottom md:max-w-56">
                    {item.label}
                  </span>
                </Link>
              ) : (
                <span aria-current="page" dir="auto" className="text-foreground">
                  {item.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

/** Every page title: large and left (listings) or centred (content, order and error pages), with one line under it when it helps. */
export function PageHead({ title, note, crumbs, center = false, className }: { title: ReactNode; note?: ReactNode; crumbs?: Crumb[]; center?: boolean; className?: string }) {
  return (
    <header className={cn("pb-6 md:pb-8", crumbs ? "pt-2" : "pt-8 md:pt-14", center && "text-center", className)}>
      {crumbs ? <Breadcrumbs items={crumbs} className={cn("pb-2", center && "flex justify-center")} /> : null}
      <h1 dir="auto" className="text-h1 break-words">
        {title}
      </h1>
      {note ? <p className="pt-2 text-subtle">{note}</p> : null}
    </header>
  );
}

/** `small` is for the rows after a product (Impulse sets those headings a step down). */
export function SectionHead({ title, href, linkLabel = "View all", note, small = false }: { title: string; href?: string; linkLabel?: string; note?: ReactNode; small?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-4 pb-8 md:pb-10 xl:pb-12">
      <div className="min-w-0">
        <h2 className={small ? "text-h3" : "text-h2"}>{title}</h2>
        {note ? <p className="pt-1 text-small text-muted-foreground">{note}</p> : null}
      </div>
      {href ? (
        <Button asChild variant="outline" size="md" className="shrink-0 border px-4 text-small">
          <Link href={href} aria-label={linkLabel + ": " + title}>
            {linkLabel}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

/** Empty, not found and error blocks: an icon, a title, one line, and what to do next. */
export function Notice({ title, children, action, icon: Icon = ShoppingBag, as: Heading = "h2", role, className }: { title: string; children?: ReactNode; action?: ReactNode; icon?: LucideIcon; as?: "h1" | "h2"; role?: "alert" | "status"; className?: string }) {
  return (
    <div role={role} className={cn("mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center md:py-20", className)}>
      <span aria-hidden className="relative mb-6 inline-flex size-20 shrink-0">
        <span className="absolute inset-0 rotate-8 rounded-panel r-block-1" />
        <span className="relative inline-flex size-full -rotate-4 items-center justify-center rounded-panel r-block-2">
          <Icon className="size-8" />
        </span>
      </span>
      <Heading className={Heading === "h1" ? "text-h1" : "text-h2"}>{title}</Heading>
      {children ? (
        <p dir="auto" className="pt-3 text-subtle">
          {children}
        </p>
      ) : null}
      {action ? <div className="flex flex-wrap items-center justify-center gap-3 pt-6">{action}</div> : null}
    </div>
  );
}

export function ContinueShopping({ label = "Continue shopping", variant = "primary" }: { label?: string; variant?: "primary" | "outline" }) {
  return (
    <Button asChild variant={variant}>
      <Link href={storePaths.catalog}>{label}</Link>
    </Button>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block rounded-field r-shimmer", className)} />;
}

export function GridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div role="status" className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 lg:gap-x-4">
      <span className="sr-only">Loading products</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="aspect-[3/4] rounded-soft" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ))}
    </div>
  );
}

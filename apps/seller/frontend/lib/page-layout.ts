/**
 * Sprint 15a: the width of every dashboard page, decided in ONE place. The shell (components/layout/PageShell.tsx) wraps every page of the store dashboard in a
 * PageContainer of the variant this returns, so a page cannot forget the container and cannot set its own outer padding, margin or max-width.
 *
 * EVERY variant has the same left edge and the same gutters (px-4 sm:px-6 lg:px-8, py-6 lg:py-8): a variant only limits how wide the content may grow, and
 * the content is LEFT-aligned (never centred), so the heading of every page starts at the same x at every screen width. There is no narrow variant: a form
 * that needs a shorter line keeps the common page width and limits only its own fields (max-w-xl or max-w-2xl on the inner form).
 *
 *   default  every normal page                                   max-w-7xl
 *   wide     big tables and charts (the documented exception)    max-w-screen-2xl
 *   bleed    the POS counter: no padding, the full viewport
 */
export type PageVariant = "default" | "wide" | "bleed";

/** Path after `/s/<storeId>`, first match wins. A pattern ends with `/*` to take every deeper path too. `[x]` matches one segment. */
export const PAGE_VARIANTS: ReadonlyArray<readonly [string, PageVariant]> = [
  ["/pos", "bleed"],
  ["/orders/print", "default"],
  ["/orders/[x]", "default"],
  ["/orders", "wide"],
  ["/products/import", "default"],
  ["/products/new", "default"],
  ["/products/[x]", "default"],
  ["/products", "wide"],
  ["/customers/[x]", "default"],
  ["/customers", "wide"],
  ["/blog/new", "default"],
  ["/blog/[x]", "default"],
  ["/blog", "wide"],
  ["/pages/new", "default"],
  ["/pages/[x]", "default"],
  ["/pages", "wide"],
  ["/support/new", "default"],
  ["/support/[x]", "default"],
  ["/support", "wide"],
  ["/inventory", "wide"],
  ["/analytics", "wide"],
  ["/earnings", "wide"],
  ["/abandoned-carts", "wide"],
  ["/reviews", "wide"],
  ["/categories", "wide"],
  ["/discounts", "wide"],
  ["/inbox", "wide"],
  ["/media", "wide"],
  ["/returns", "wide"],
];

function matches(pattern: string, path: string): boolean {
  const open = pattern.endsWith("/*");
  const want = (open ? pattern.slice(0, -2) : pattern).split("/");
  const have = path.split("/");
  if (open ? have.length <= want.length : have.length !== want.length) return false;
  return want.every((segment, i) => segment === "[x]" || segment === have[i]);
}

/** The variant for a browser pathname such as `/s/65a.../orders/65b...`. Anything not listed (the dashboard home, settings, billing, account, ...) is `default`. */
export function pageVariantFor(pathname: string | null | undefined): PageVariant {
  const path = String(pathname ?? "").split("?")[0].replace(/\/+$/, "");
  const inStore = /^\/s\/[^/]+(\/.*)?$/.exec(path);
  const rest = inStore ? (inStore[1] ?? "") : path;
  if (rest === "") return "default";
  for (const [pattern, variant] of PAGE_VARIANTS) if (matches(pattern, rest)) return variant;
  return "default";
}

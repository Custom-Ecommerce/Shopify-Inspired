/**
 * Sprint 15a: the width of every console page, decided in ONE place (see the seller portal's lib/page-layout.ts). The dashboard layout wraps every page in a
 * PageContainer of the variant this returns; a page must not set its own outer padding, margin or max-width.
 *
 * Every variant has the same left edge and the same gutters; a variant only limits how wide the (left-aligned) content may grow.
 *
 *   default  every normal page                                   max-w-7xl
 *   wide     big tables (the documented exception)               max-w-screen-2xl
 *   bleed    no padding, the full viewport (unused by the console today)
 */
export type PageVariant = "default" | "wide" | "bleed";

/** First match wins. `[x]` matches one segment. */
export const PAGE_VARIANTS: ReadonlyArray<readonly [string, PageVariant]> = [
  ["/stores/[x]", "default"],
  ["/stores", "wide"],
  ["/orders", "wide"],
  ["/products", "wide"],
  ["/reviews", "wide"],
  ["/sellers", "wide"],
  ["/support", "wide"],
  ["/contact", "wide"],
  ["/subscriptions", "wide"],
  ["/subscription-payments", "wide"],
  ["/commission", "wide"],
  ["/sync", "wide"],
  ["/audit", "wide"],
  ["/users", "wide"],
];

function matches(pattern: string, path: string): boolean {
  const want = pattern.split("/");
  const have = path.split("/");
  return want.length === have.length && want.every((segment, i) => segment === "[x]" || segment === have[i]);
}

export function pageVariantFor(pathname: string | null | undefined): PageVariant {
  const path = String(pathname ?? "").split("?")[0].replace(/\/+$/, "");
  if (path === "") return "default";
  for (const [pattern, variant] of PAGE_VARIANTS) if (matches(pattern, path)) return variant;
  return "default";
}

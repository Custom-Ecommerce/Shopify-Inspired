import type { ReactNode } from "react";
import { fontMono, fontSans } from "@/lib/store-fonts";

/**
 * The <html> and <body> of everything that is not the marketing site: a seller's store and the store-unavailable pages. Sprint 15 phase 3 moved this out of
 * app/layout.tsx unchanged (same classes, same attributes), so a store's markup is exactly what it was.
 */
export function StoreRoot({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${fontSans.variable} ${fontMono.variable}`}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased selection:bg-primary/15 selection:text-primary">{children}</body>
    </html>
  );
}

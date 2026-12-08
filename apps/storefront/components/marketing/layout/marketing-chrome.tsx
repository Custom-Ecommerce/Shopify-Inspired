import type { ReactNode } from "react";
import { SiteFooter } from "@/components/marketing/layout/site-footer";
import { SiteHeader } from "@/components/marketing/layout/site-header";
import { RevealOnScroll } from "@/components/marketing/motion/reveal-on-scroll";
import type { SiteView } from "@/lib/site-content-chain";

/** The frame of every marketing page: skip link, header, the page, footer. The live pages and the admin's Preview use the same one, with different content. */
export function MarketingChrome({ site, banner, children }: { site: SiteView; banner?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col antialiased">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      {banner}
      <SiteHeader site={site} />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter site={site} />
      <RevealOnScroll />
    </div>
  );
}

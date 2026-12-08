import { Container } from "@/components/shared/container";
import { BrandMark } from "@/components/shared/brand-mark";
import { Button } from "@/components/ui/button";
import { navLinks } from "@/content/marketing/nav";
import { BRAND } from "@/lib/brand";
import type { SiteView } from "@/lib/site-content-chain";
import { isLinkLive, settingsModel } from "@/lib/site-view";
import { getSellerPortalUrl } from "@/lib/urls";
import { ActiveLink } from "./active-link";
import { MobileNav } from "./mobile-nav";

/** Brand, up to four links, log in, and the one primary action. On a phone the action stays in the bar and the rest goes into the menu. */
export function SiteHeader({ site }: { site: SiteView }) {
  const settings = settingsModel(site, BRAND.name);
  const brand = { name: settings.brandName, logo: settings.logo };
  // A link to a part that is hidden is not offered (no link to nothing).
  const links = navLinks.filter((link) => isLinkLive(site, link.href));
  return (
    <header className="mk-header sticky top-0 z-40 w-full border-b border-border bg-background">
      <Container className="flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-8">
          <BrandMark brand={brand} className="min-h-11 min-w-0" />
          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {links.map((link) => (
              <ActiveLink
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-md px-3 text-base text-muted-foreground underline-offset-8 hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-primary aria-[current=page]:decoration-2"
              >
                {link.label}
              </ActiveLink>
            ))}
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost" className="hidden min-h-11 px-3 text-base font-medium lg:inline-flex">
            <a href={getSellerPortalUrl("login")}>Log in</a>
          </Button>
          <Button asChild className="min-h-11 rounded-full px-4 text-sm font-semibold shadow-none sm:text-base">
            <a href={getSellerPortalUrl("signup")}>Start free</a>
          </Button>
          <MobileNav brand={brand} links={links} />
        </div>
      </Container>
    </header>
  );
}

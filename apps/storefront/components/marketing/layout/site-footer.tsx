import Link from "next/link";
import { BrandMark } from "@/components/shared/brand-mark";
import { Container } from "@/components/shared/container";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { BRAND } from "@/lib/brand";
import type { SiteView } from "@/lib/site-content-chain";
import { footerModel, settingsModel } from "@/lib/site-view";

const LINK = "inline-flex min-h-11 min-w-11 items-center rounded-sm text-base text-muted-foreground underline-offset-4 hover:text-foreground hover:underline [overflow-wrap:anywhere]";

/** An address from the footer content: a path on this site is a link of the app, anything else (an https address) is an ordinary link. */
function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return href.startsWith("/") ? (
    <Link href={href} className={LINK}>
      {children}
    </Link>
  ) : (
    <a href={href} className={LINK} rel="noopener noreferrer">
      {children}
    </a>
  );
}

/**
 * Sprint 15 phase 3: the footer is the "Footer" section of the site content (link groups, the rights line) and the "Site settings" (WhatsApp, email, social links).
 * What is not set is not shown: no empty column, no WhatsApp line without a number. The legal links are the legal documents that are published.
 * Phase 4: the brand (and the tagline, when there is one) opens the footer, and the groups sit beside it.
 */
export function SiteFooter({ site }: { site: SiteView }) {
  const year = new Date().getFullYear();
  const model = footerModel(site, BRAND.name);
  const settings = settingsModel(site, BRAND.name);

  return (
    <footer className="mt-auto border-t border-border bg-muted/50">
      <Container className="py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)]">
          <div className="flex flex-col items-start gap-3">
            <BrandMark brand={{ name: settings.brandName, logo: settings.logo }} className="min-h-11" />
            {settings.tagline ? <p className="mk-body text-muted-foreground">{settings.tagline}</p> : null}
          </div>

          {model.columns.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))]">
              {model.columns.map((column) => (
                <nav key={column.title} aria-label={column.title} className="min-w-0">
                  <p className="text-base font-semibold text-foreground">{column.title}</p>
                  <ul className="mt-1">
                    {column.links.map((link) => (
                      <li key={link.label}>
                        <FooterLink href={link.href}>{link.label}</FooterLink>
                      </li>
                    ))}
                    {column.whatsapp ? (
                      <li>
                        <a href={`https://wa.me/${column.whatsapp}`} className={LINK}>
                          WhatsApp support
                        </a>
                      </li>
                    ) : null}
                    {column.email ? (
                      <li>
                        <a href={`mailto:${column.email}`} className={LINK}>
                          {column.email}
                        </a>
                      </li>
                    ) : null}
                  </ul>
                </nav>
              ))}
            </div>
          ) : null}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6">
          {model.legal.length > 0 || model.social.length > 0 ? (
            <div className="flex flex-wrap gap-x-8 gap-y-1">
              {model.legal.length > 0 ? (
                <nav aria-label="Legal">
                  <ul className="flex flex-wrap gap-x-6">
                    {model.legal.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className={LINK}>
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
              {model.social.length > 0 ? (
                <nav aria-label="Social">
                  <ul className="flex flex-wrap gap-x-6">
                    {model.social.map((link) => (
                      <li key={link.url}>
                        <a href={link.url} className={LINK} rel="noopener noreferrer">
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-4">
            <p className="text-base text-muted-foreground">
              &copy; {year} {settings.brandName}.{model.rights ? " " + model.rights : ""}
            </p>
            <ThemeToggle />
          </div>
        </div>
      </Container>
    </footer>
  );
}

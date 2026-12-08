import Link from "next/link";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { BRAND } from "@/lib/brand";
import type { SiteView } from "@/lib/site-content-chain";
import { footerModel, settingsModel } from "@/lib/site-view";

const LINK =
  "inline-flex min-h-10 items-center rounded-sm text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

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
 */
export function SiteFooter({ site }: { site: SiteView }) {
  const year = new Date().getFullYear();
  const model = footerModel(site, BRAND.name);
  const brand = settingsModel(site, BRAND.name).brandName;

  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {model.columns.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
            {model.columns.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <p className="text-sm font-medium text-foreground">{column.title}</p>
                <ul className="mt-3 space-y-0.5">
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

        <div className={(model.columns.length > 0 ? "mt-14 border-t border-border pt-6 " : "") + "flex flex-col gap-4 md:flex-row md:items-center md:justify-between"}>
          <p className="text-sm text-muted-foreground">
            &copy; {year} {brand}.{model.rights ? " " + model.rights : ""}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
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
            <ThemeToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}

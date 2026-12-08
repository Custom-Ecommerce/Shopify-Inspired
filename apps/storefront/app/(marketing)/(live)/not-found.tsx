import type { Metadata } from "next";
import { SecondaryButton, SignupButton } from "@/components/marketing/cta/actions";
import { ApplyThemeCookie } from "@/components/marketing/layout/apply-theme-cookie";
import { Container } from "@/components/shared/container";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/** The marketing site's own 404, inside the header and footer: what happened and the ways on. */
export default function MarketingNotFound() {
  return (
    <Container className="mk-section">
      <ApplyThemeCookie />
      <h1 id="page-title" data-testid="marketing-not-found" className="mk-h1 max-w-3xl text-foreground">
        We could not find that page
      </h1>
      <p className="mk-lead mt-4 text-muted-foreground">The address may be mistyped, or the page may have moved.</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <SignupButton />
        <SecondaryButton href="/" label="Go to the home page" />
      </div>
    </Container>
  );
}

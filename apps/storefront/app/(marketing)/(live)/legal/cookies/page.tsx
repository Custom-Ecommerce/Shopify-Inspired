import type { Metadata } from "next";
import { LegalBody } from "@/components/marketing/pages/legal-body";
import { Container } from "@/components/shared/container";
import { loadSiteContent } from "@/lib/site-content";
import { legalModel } from "@/lib/site-view";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const doc = legalModel(await loadSiteContent(), "legal-cookies");
  const metadata = buildPageMetadata({ title: doc?.title ?? "Cookie Policy", path: "/legal/cookies" });
  // An unpublished document says so; search engines are told not to keep that.
  if (doc === null) metadata.robots = { index: false };
  return metadata;
}

/**
 * The policy is the owner's published document. Under it, published or not, stands the one fact the software itself has to state: the cookie a store sets for a
 * shopper who closes the announcement bar (PLATFORM_BANNER_COOKIE; the storefront-data checks read this file for its name).
 */
export default async function LegalPage() {
  return (
    <>
      <LegalBody site={await loadSiteContent()} docKey="legal-cookies" />
      <Container className="pb-(--mk-section)">
        <h2 className="mk-h3 text-foreground">The announcement bar cookie on stores</h2>
        <p className="mk-body mt-3 text-foreground">
          <strong>mz_banner_closed</strong>: remembers that a shopper closed the announcement bar on a store, so it stays closed. It is set only when the shopper
          closes the bar, on that store&apos;s own address, and holds only the number of the announcement. It lasts up to one year and is not used for tracking or
          advertising. A new announcement is shown again.
        </p>
      </Container>
    </>
  );
}

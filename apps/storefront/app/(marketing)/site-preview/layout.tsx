import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import React from "react";
import { MarketingChrome } from "@/components/marketing/layout/marketing-chrome";
import { SitePreviewBanner } from "@/components/marketing/preview/site-preview-banner";
import { SITE_PREVIEW_TOKEN_HEADER, loadPreviewSiteContentOnce } from "@/lib/site-content";

// Sprint 15 phase 3: the admin console's Preview. Always rendered per request (the token comes from the request), never indexed, never sent as a referrer. A request
// without a token the seller backend accepts is a plain 404: the route reveals nothing about itself.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true }, referrer: "no-referrer" };

export default async function SitePreviewLayout({ children }: { children: React.ReactNode }) {
  const token = (await headers()).get(SITE_PREVIEW_TOKEN_HEADER);
  const site = token === null ? null : await loadPreviewSiteContentOnce(token);
  if (site === null) notFound();
  return (
    <MarketingChrome site={site} banner={<SitePreviewBanner />}>
      {children}
    </MarketingChrome>
  );
}

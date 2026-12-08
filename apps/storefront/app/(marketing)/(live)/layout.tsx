import React from "react";
import { MarketingChrome } from "@/components/marketing/layout/marketing-chrome";
import { loadSiteContent } from "@/lib/site-content";

// Sprint 15 phase 3: the marketing pages are static and refresh every minute (and at once when an admin publishes: the storefront's /api/revalidate drops the
// site-content tags). The header and footer read the same content as the page, through the same cached read.
export const revalidate = 60;

export default async function LiveMarketingLayout({ children }: { children: React.ReactNode }) {
  const site = await loadSiteContent();
  return <MarketingChrome site={site}>{children}</MarketingChrome>;
}

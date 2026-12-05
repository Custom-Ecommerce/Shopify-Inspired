import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { settingsPageOf, storePaths } from "@markaz/storefront-data";
import { loadContentPage } from "@markaz/storefront-data/server";
import { contentToPlainText } from "@markaz/platform-kit/content-markdown";
import { resolveStore } from "@/lib/tenancy/resolve-store";
import { resolveTransport } from "@/lib/sources";
import { getTenantTheme } from "@/lib/themes";
import { NoIndex } from "@/components/no-index";

type Params = { params: Promise<{ tenantKey: string; slug: string }> };

/** S11-B9d2: the About page made from the seller's settings, or the contact page. Never platform copy. */
async function settingsPage(tenantKey: string, slug: string) {
  const result = await resolveStore(tenantKey, "slug");
  return result.outcome === "ok" ? settingsPageOf(slug, result.store.content ?? null) : null;
}

/** One read per request: the page and its metadata share it. */
const loadPage = cache(async (tenantKey: string, slug: string) => {
  const transport = await resolveTransport({ kind: "tenant", key: tenantKey });
  return transport ? loadContentPage(transport, slug) : ({ status: "none" } as const);
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { tenantKey, slug } = await params;
  const outcome = await loadPage(tenantKey, slug);
  const title = outcome.status === "ok" ? outcome.page.title : outcome.status === "none" ? (await settingsPage(tenantKey, slug))?.title : undefined;
  if (title === undefined) return {};
  const result = await resolveStore(tenantKey, "slug");
  const full = result.outcome === "ok" ? title + " | " + result.store.name : title;
  return { title: { absolute: full }, alternates: { canonical: storePaths.page(slug) }, openGraph: { type: "website", title: full } };
}

/**
 * Sprint 7 (S7-B3): a static page. The store's own PUBLISHED page comes first, as the safe tree. A store with no page at that address has only what its
 * settings make (S11-B9d2): /pages/about from the About text, else a 404; /pages/contact, the form and the store's contacts. A page the seller has not
 * published (a draft) is a 404 and never falls back. A backend that cannot be reached shows the contact page, else the unavailable page.
 */
export default async function TenantContentPage({ params }: Params) {
  const { tenantKey, slug } = await params;
  const { Content, Unavailable } = (await getTenantTheme(tenantKey)).pages;
  const outcome = await loadPage(tenantKey, slug);

  if (outcome.status === "ok") {
    return <Content title={outcome.page.title} body={contentToPlainText(outcome.page.content)} content={outcome.page.content} slug={slug} />;
  }
  if (outcome.status === "draft") notFound();

  // With the pages unreachable only the contact page is drawn: the seller may have published their own About, and theirs wins.
  const made = outcome.status === "none" || slug === "contact" ? await settingsPage(tenantKey, slug) : null;
  if (made) return <Content title={made.title} body={made.body} imageUrl={made.imageUrl} slug={slug} />;
  if (outcome.status === "unavailable") {
    return (
      <>
        <NoIndex />
        <Unavailable message="We could not load this page just now. Please try again in a moment." retryHref={storePaths.page(slug)} />
      </>
    );
  }
  notFound();
}

import "../../../globals.css";
import React from 'react';
import type { Metadata, Viewport } from 'next';
import { cookies, headers } from 'next/headers';
import { permanentRedirect, redirect } from 'next/navigation';
import { classifyHost, customDomainRedirect, requestHostWithPort } from '@markaz/platform-kit/tenancy-host';
import { THEME_COLOR_MODE_COOKIE, canonicalStoreOrigin, letterIconDataUrl, resolveColorMode, storeLookupRedirect, themeModeStyleSheet } from '@markaz/storefront-data';
import { StorefrontProvider } from '@markaz/storefront-data/client';
import { HostStrip } from '@markaz/storefront-data/host-strip';
import { BestForRow } from '@markaz/storefront-data/best-for-row';
import { getThemeEntry } from '@markaz/platform-kit/themes';
import { loadContentFooterLinks, loadStoreChrome } from '@markaz/storefront-data/server';
import { resolveStore } from '@/lib/tenancy/resolve-store';
import { resolveTransport } from '@/lib/sources';
import { getTheme, resolveEffectiveTheme } from '@/lib/themes';
import { ThemeScope } from '@/components/theme-scope';
import { ThemeStylesheet } from '@/components/theme-stylesheet';
import { TenantProvider, type TenantSnapshot } from '@/context/tenant-context';
import { StoreShell } from '@/containers/shell';
import { PreviewBanner } from '@/components/preview-banner';
import { PlatformBannerHost } from '@/components/platform-banner-host';
import { loadPlatformBanner } from '@/lib/platform-banner';
import { PLATFORM_BANNER_COOKIE, platformBannerClosed } from '@markaz/storefront-data/platform-banner-rules';
import { requestOrigin } from '@/lib/request-origin';

/**
 * The head tags of every page of a store (GAP 13, Sprint 4 SB-5): the title and description from the store's SEO fields
 * (the name and profile description when empty), Open Graph and Twitter tags, and robots. A store that is not live, and
 * any Preview, is noindex (D-078). resolveStore is wrapped in React cache(), so this shares the layout's own read. A page
 * with its own title (product pages) overrides the title; the home page adds the canonical link.
 */
export async function generateMetadata({ params }: { params: Promise<{ tenantKey: string }> }): Promise<Metadata> {
  const { tenantKey } = await params;
  const result = await resolveStore(tenantKey, 'slug');
  if (result.outcome !== 'ok') return { robots: { index: false, follow: false } };
  const store = result.store;
  const title = store.seo.title ?? store.name;
  // S11-B9d1 (D-130): only the store's own words. null (not undefined) keeps the platform's description from being inherited.
  const description = store.seo.description ?? store.content?.tagline ?? store.profile?.description ?? null;
  // The tab icon: the seller's favicon, else the logo, else a letter from the store's name. Never the platform's.
  const icon = store.content?.faviconUrl ?? store.branding.logoUrl ?? letterIconDataUrl(store.name);
  const image = store.seo.imageUrl ?? store.branding.bannerUrl ?? store.branding.logoUrl ?? null;
  // S7-B6: a store with a verified custom domain is canonical on it, whichever host this request came in on (the platform subdomain keeps working).
  const origin = canonicalStoreOrigin({ requestOrigin: await requestOrigin(), customDomain: store.customDomain });
  const live = store.status === 'active' && result.previewToken === null;
  return {
    title: { absolute: title },
    description,
    icons: { icon: [{ url: icon }], apple: [{ url: icon }] },
    ...(origin ? { metadataBase: new URL(origin) } : {}),
    openGraph: { type: 'website', siteName: store.name, title, ...(description ? { description } : {}), ...(image ? { images: [{ url: image }] } : {}) },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, ...(description ? { description } : {}), ...(image ? { images: [image] } : {}) },
    robots: live ? { index: true, follow: true } : { index: false, follow: false },
  };
}

/** S11-B9d2: the browser's own bar follows the store's light or dark choice, not the platform's pages. */
export async function generateViewport({ params }: { params: Promise<{ tenantKey: string }> }): Promise<Viewport> {
  const { tenantKey } = await params;
  const result = await resolveStore(tenantKey, 'slug');
  const mode = result.outcome === 'ok' ? (result.store.themeConfig?.colorMode ?? 'light') : 'system';
  const light = '#ffffff';
  const dark = '#0b0b0c';
  return {
    width: 'device-width',
    initialScale: 1,
    themeColor: mode === 'system' ? [{ media: '(prefers-color-scheme: light)', color: light }, { media: '(prefers-color-scheme: dark)', color: dark }] : mode === 'dark' ? dark : light,
  };
}

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenantKey: string }>;
}) {
  const { tenantKey } = await params;
  const result = await resolveStore(tenantKey, 'slug');

  // S11-B9d2: "Store Not Found" only for the backend's 404; a backend that cannot be reached is a 503 "try again" page. A store that has not gone live yet
  // shows "opening soon" with no products (Sprint 4, D-094); its owner still sees it through Preview. `redirect` returns `never`.
  if (result.outcome !== 'ok') redirect(storeLookupRedirect(result, (await headers()).get('x-markaz-path') ?? '/') ?? '/store-not-found');

  const store = result.store;

  // S7-B6: the seller asked the platform address to send visitors to the custom domain. A permanent redirect (308) to the same path, only for a live store
  // with a VERIFIED domain, never for a preview, and never from the custom host itself (so no loop). Decided by customDomainRedirect (platform-kit, tested).
  if (tenantKey.includes('.') === false) {
    const h = await headers();
    const requestHost = requestHostWithPort(h, process.env) ?? '';
    const kind = classifyHost(requestHost, { rootDomain: process.env.ROOT_DOMAIN || 'localhost:3000', platformHostnames: process.env.PLATFORM_HOSTNAMES || '127.0.0.1,[::1]' });
    const target = customDomainRedirect({
      requestHost: kind.host,
      requestKind: kind.kind,
      store: { status: store.status, domain: store.customDomain ?? null, redirectToCustomDomain: store.redirectToCustomDomain === true },
      preview: result.previewToken !== null,
      pathAndSearch: h.get('x-markaz-path') ?? '/',
      scheme: requestHost.includes('localhost') ? 'http' : 'https',
    });
    if (target !== null) permanentRedirect(target);
  }

  const effectiveTheme = resolveEffectiveTheme(store.theme.activeTheme);
  const theme = await getTheme(effectiveTheme.slug);
  // S11-B3 (FIX NOW B): the light/dark mode (the shopper's cookie, else the seller's choice; light for a theme without dark) and the accent stylesheet.
  const cookieStore = await cookies();
  const colorMode = resolveColorMode(effectiveTheme.slug, store.themeConfig?.colorMode, cookieStore.get(THEME_COLOR_MODE_COOKIE)?.value);
  const appearanceCss = store.themeConfig ? themeModeStyleSheet(effectiveTheme.slug, store.themeConfig) : '';

  const snapshot: TenantSnapshot = {
    tenantKind: 'tenant',
    storeId: store.id,
    slug: store.slug,
    internalHandle: store.internalHandle ?? '',
    storeName: store.name,
    storeStatus: store.status,
    checkoutEnabled: store.status === 'active',
    noindex: store.status !== 'active' || result.previewToken !== null,
    effectiveTheme,
    themeConfig: store.themeConfig ?? null,
    commerce: {
      currency: store.commerce.currency,
      locale: 'en-PK',
      codEnabled: store.commerce.codEnabled,
      cardEnabled: store.commerce.cardEnabled,
      deliveryRate: store.commerce.deliveryRate,
      // S11-B9a (D-130): only the seller's own limit. Null (or 0): the store has no free-delivery offer, so nothing is said about one.
      freeDeliveryThreshold: store.commerce.freeDeliveryThreshold || null,
      whatsappNumber: store.commerce.whatsappNumber,
      deliveryEstimate: store.commerce.deliveryEstimate ?? null,
      returnWindowDays: store.commerce.returnWindowDays ?? null,
    },
    content: store.content ?? null,
    profile: store.profile,
    social: store.social,
    branding: {
      logoUrl: store.branding.logoUrl,
      bannerUrl: store.branding.bannerUrl ?? null,
      announcementText: store.branding.announcementText,
      socialProofEnabled: store.features.socialProofEnabled,
    },
  };

  // Themes that build navigation and search from the catalogue ask for it once here. Others never trigger the extra reads.
  const transport = theme.wantsChrome ? await resolveTransport({ kind: 'tenant', key: tenantKey }) : null;
  const chrome = transport ? await loadStoreChrome(transport) : undefined;

  // Sprint 7 (S7-B3): the footer links the store's content adds: the published pages the seller put in the footer, and the Blog when there is an article.
  // Read under the store's static tag (a publish, unpublish or delete of an article or page drops it). Never throws for an unreachable backend.
  const contentTransport = transport ?? (await resolveTransport({ kind: 'tenant', key: tenantKey }));
  const contentLinks = contentTransport ? await loadContentFooterLinks(contentTransport) : [];

  // S11-B9c (D-132): the platform's announcement bar, if one is live for this store. Null on any failure.
  const platformBanner = await loadPlatformBanner(store.id, result.previewToken);

  // The storefront provider keeps this store's cart apart from every other store's, and sends orders and quotes through
  // the same-origin BFF.
  return (
    <TenantProvider value={snapshot}>
      {/* S11-B9d1: only this theme's stylesheet. */}
      <ThemeStylesheet slug={effectiveTheme.slug} />
      <ThemeScope slug={effectiveTheme.slug} mode={colorMode} css={appearanceCss} />
      <StorefrontProvider storeKey={store.id} cardEnabled={store.commerce.cardEnabled} codEnabled={store.commerce.codEnabled} preview={result.previewToken !== null}>
        {/* S11-B9c: the platform announcement, first on the page and outside the theme (hidden on checkout and confirmation by the host itself). */}
        {platformBanner !== null && (
          <PlatformBannerHost
            key={platformBanner.version}
            banner={platformBanner}
            closed={platformBannerClosed(cookieStore.get(PLATFORM_BANNER_COOKIE)?.value, platformBanner)}
          />
        )}
        {/* S11-A: only in the seller's preview, above the theme and outside it. The live store never renders it. The data below is the seller's own. */}
        {result.previewToken !== null && <HostStrip kind="preview" />}
        <StoreShell snapshot={snapshot} theme={theme} chrome={chrome} contentLinks={contentLinks}>
          <div className="tenant-boundary">{children}</div>
        </StoreShell>
        {/* S11-D: only in the seller's preview, the last row under the theme's footer (the banner's spacer keeps its fixed bar off it). */}
        {result.previewToken !== null && <BestForRow bestFor={getThemeEntry(effectiveTheme.slug)?.bestFor} />}
        {result.previewToken !== null && <PreviewBanner notLiveYet={store.status !== 'active'} />}
      </StorefrontProvider>
    </TenantProvider>
  );
}

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { PREVIEW_COOKIE_NAME, PREVIEW_CREDENTIAL_HEADER, PREVIEW_QUERY_PARAM, isPreviewTokenShape } from '@markaz/platform-kit/preview';
import { RESERVED_SUBDOMAINS, STORE_SLUG_MAX_LENGTH, STORE_SLUG_MIN_LENGTH } from '@markaz/platform-kit/reservation';
import { THEME_MANIFEST } from '@markaz/platform-kit/themes';
import { classifyHost, hostAllowsPreview, requestHostWithPort } from '@markaz/platform-kit/tenancy-host';
import { PREVIEW_CACHE_CONTROL, confirmPreviewToken, previewCookie, previewSecondsLeft, withoutPreviewParam } from '@markaz/storefront-data/preview';

export const config = {
  matcher: [
    // Sprint 15 phase 1: a static picture (public/themes/*.webp, public/theme-previews/*) is never a page, so the host rules below do not apply to it. Before this,
    // the image optimizer's own read of such a file went through them and was answered with something that is not an image ("isn't a valid image", 400), so
    // every picture on /themes came up broken.
    '/((?!_next/static|_next/image|favicon.ico|theme-assets/|mz-fonts/|.*\\.(?:webp|avif|png|jpe?g|gif|svg|ico)$).*)',
  ],
};

/**
 * Sprint 15 phase 3: the admin console's "Preview" of the marketing site opens /site-preview/... with a short token in the query (?t=). The marketing pages are static
 * and cannot read the query, so the middleware hands a well-formed token to the preview pages as a request header. The seller backend is what checks it (signature and
 * expiry); a malformed one is dropped here and the preview answers 404. This is the same shape as @markaz/platform-kit/site-preview isSitePreviewTokenShape, copied here
 * because that file uses node:crypto and the middleware runs on the edge.
 */
const SITE_PREVIEW_TOKEN_HEADER = 'x-site-preview-token';
const SITE_PREVIEW_TOKEN_SHAPE = /^[0-9]{9,12}\.[A-Za-z0-9_-]{16,32}\.[A-Za-z0-9_-]{43}$/;

function passSitePreviewToken(requestHeaders: Headers, url: URL): void {
  if (url.pathname !== '/site-preview' && !url.pathname.startsWith('/site-preview/')) return;
  const token = url.searchParams.get('t');
  if (token !== null && token.length <= 120 && SITE_PREVIEW_TOKEN_SHAPE.test(token)) requestHeaders.set(SITE_PREVIEW_TOKEN_HEADER, token);
}

/** A store's host label: the platform-kit slug limit, as a DNS label (no hyphen at either end). */
const STORE_LABEL = new RegExp(`^[a-z0-9][a-z0-9-]{${STORE_SLUG_MIN_LENGTH - 2},${STORE_SLUG_MAX_LENGTH - 2}}[a-z0-9]$`);

/**
 * Emits a redirect with an explicit absolute `location`. Relative locations are
 * resolved against the request host by browsers, which turns a redirect to the
 * platform root into a redirect back to the subdomain it came from.
 */
function redirectTo(target: string, status: 307 | 308): NextResponse {
  return new NextResponse(null, { status, headers: { location: target } });
}

/**
 * A preview link was opened on a store host (D-019). The token leaves the URL here whatever happens: a good one becomes the
 * host-only cookie, anything else just lands on the live store. Only the seller backend can say which it is.
 */
async function enterPreview(request: NextRequest, storeKey: string, host: string): Promise<NextResponse> {
  const url = request.nextUrl;
  const token = url.searchParams.get(PREVIEW_QUERY_PARAM);
  const scheme = (request.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', '')).split(',')[0].trim();
  const response = redirectTo(`${scheme}://${host}${withoutPreviewParam(url.pathname, url.search)}`, 307);
  response.headers.set('cache-control', PREVIEW_CACHE_CONTROL);
  response.headers.set('referrer-policy', 'no-referrer');

  if (isPreviewTokenShape(token)) {
    const baseUrl = process.env.SELLER_BACKEND_API_URL || 'http://localhost:4001';
    if (await confirmPreviewToken({ baseUrl, storeKey, token })) {
      const seconds = previewSecondsLeft(token, Date.now());
      if (seconds > 0) response.headers.append('set-cookie', previewCookie(token, seconds, process.env.NODE_ENV === 'production'));
    }
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl;
  // S7-B6: x-forwarded-host is believed only where a trusted proxy writes it (the D-081 settings, or Vercel); otherwise the Host header is the host.
  // A client that reaches the app directly cannot pick a store, or a custom domain, with a forged forwarded header.
  const rawHost = requestHostWithPort(request.headers, process.env) ?? '';
  let host = rawHost;
  if (host.endsWith('.')) host = host.slice(0, -1);

  if (
    url.pathname.startsWith('/tenant') ||
    url.pathname.startsWith('/demo') ||
    url.pathname.startsWith('/_internal')
  ) {
    return new NextResponse(null, { status: 404 });
  }

  const rootDomain = process.env.ROOT_DOMAIN || 'localhost:3000';
  const platformHostnames = process.env.PLATFORM_HOSTNAMES || '127.0.0.1,[::1]';
  const classified = classifyHost(host, { rootDomain, platformHostnames });

  if (url.pathname === '/store-not-found' || url.pathname === '/store-unavailable' || url.pathname === '/store-temporarily-unavailable') {
    return NextResponse.next();
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete('x-markaz-tier');
  requestHeaders.delete('x-markaz-kind');
  requestHeaders.delete('x-markaz-tenant');
  requestHeaders.delete('x-markaz-theme');
  requestHeaders.delete('x-markaz-noindex');
  // Only this middleware may set the preview token header (below, for the marketing host); a browser that sends it itself is not believed.
  requestHeaders.delete(SITE_PREVIEW_TOKEN_HEADER);
  // S7-B6: the path of the request, for the tenant layout's redirect to a custom domain. Only this middleware writes it.
  requestHeaders.delete('x-markaz-path');
  // Only the cookie below may set this. A browser that sends the header itself is not believed.
  requestHeaders.delete(PREVIEW_CREDENTIAL_HEADER);

  // T1: Marketing / Platform Hosts
  if (classified.kind === 'platform') {
    requestHeaders.set('x-markaz-tier', 'T1');
    requestHeaders.set('x-markaz-kind', 'marketing');
    passSitePreviewToken(requestHeaders, url);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  // An address that is not a host name at all is served nothing.
  if (classified.kind === 'invalid') return new NextResponse(null, { status: 404 });

  // T4: Custom domain candidate (S7-B6). It is served EXACTLY like the store's subdomain: the host becomes the tenant key and the request is
  // rewritten to the same /tenant/<key> routes (home, product, cart, checkout, track, pages, blog, sitemap.xml, robots.txt), and the storefront API
  // passes through. There is no /custom route. The store is resolved from the host, through the seller backend, only for a VERIFIED domain; any other
  // host reaches the store-unavailable page. A custom host never takes a preview: the preview cookie is host-only (set on the store subdomain) and
  // is not read here, and a preview token in a custom host URL is not acted on.
  if (classified.kind === 'custom') {
    requestHeaders.set('x-markaz-tier', 'T4');
    requestHeaders.set('x-markaz-kind', 'tenant');
    requestHeaders.set('x-markaz-tenant', classified.host);
    requestHeaders.set('x-markaz-path', url.pathname + url.search);
    if (url.pathname.startsWith('/api/storefront/')) {
      return NextResponse.next({ request: { headers: requestHeaders } });
    }
    return NextResponse.rewrite(new URL('/tenant/' + classified.host + url.pathname + url.search, request.url), { request: { headers: requestHeaders } });
  }

  const rootHost = rootDomain.trim().toLowerCase().replace(/:\d{1,5}$/, '');
  const labelsString = classified.host.slice(0, classified.host.length - rootHost.length - 1);
  const labels = labelsString.split('.');

  // T3 (Tenant) & Reserved
  if (labels.length === 1) {
    const label = labels[0];
    
    if (label === 'www') {
      // Production canonicalizes www -> apex with a redirect to the public domain.
      // In local development the apex *is* the server's own origin, and Next turns
      // a same-origin Location into a relative one that loops back to www, so there
      // we serve the marketing site directly instead.
      if (rootDomain.includes('localhost')) {
        requestHeaders.set('x-markaz-tier', 'T1');
        requestHeaders.set('x-markaz-kind', 'marketing');
        passSitePreviewToken(requestHeaders, url);
        return NextResponse.next({ request: { headers: requestHeaders } });
      }
      return redirectTo(`${url.protocol}//${rootDomain}${url.pathname}${url.search}`, 308);
    }

    if (['mail', 'ftp', 'cdn', 'static', 'assets', 'media', 'img', 'images', 'files', 'smtp', 'imap', 'pop', 'sftp', 'ns1', 'ns2', 'mx', 'webmail', 'autodiscover', 'vpn', 'git'].includes(label)) {
      return new NextResponse(null, { status: 404 });
    }
    
    // Theme slugs are reserved too, so this must run before the reserved branch.
    const themeKeys: string[] = THEME_MANIFEST.map((t) => t.slug);
    if (themeKeys.includes(label)) {
      return NextResponse.rewrite(new URL('/themes/' + label, request.url), { request: { headers: requestHeaders } });
    }

    const reservedList = Array.isArray(RESERVED_SUBDOMAINS) ? RESERVED_SUBDOMAINS : Object.keys(RESERVED_SUBDOMAINS || {});
    const isReserved = reservedList.includes(label) || ['admin', 'seller', 'dashboard', 'portal', 'api', 'login'].includes(label);
    
    if (isReserved) {
       if (['admin', 'seller', 'dashboard', 'portal', 'api', 'login'].includes(label)) {
         return redirectTo(process.env.SELLER_PORTAL_URL || 'http://localhost:3002', 307);
       }
       requestHeaders.set('x-markaz-tier', 'T1');
       requestHeaders.set('x-markaz-kind', 'marketing');
       return NextResponse.next({ request: { headers: requestHeaders } });
    }

    
    if (!STORE_LABEL.test(label) || label.startsWith('xn--')) {
      return new NextResponse(null, { status: 404 });
    }
    
    requestHeaders.set('x-markaz-tier', 'T3');
    requestHeaders.set('x-markaz-kind', 'tenant');
    requestHeaders.set('x-markaz-tenant', label);
    requestHeaders.set('x-markaz-path', url.pathname + url.search);
    // Preview is host-only (S7-B6): only a store subdomain takes it. hostAllowsPreview is false for any other host kind.
    const previewAllowed = hostAllowsPreview(classified.kind);
    // Later requests read the cookie and never the query. The token rides on to the server as a request header; the seller
    // backend checks it for this exact store on every call, so a stale or foreign cookie simply gets the live store.
    const previewToken = previewAllowed ? request.cookies.get(PREVIEW_COOKIE_NAME)?.value : undefined;
    const hasPreviewCookie = isPreviewTokenShape(previewToken);
    if (hasPreviewCookie) requestHeaders.set(PREVIEW_CREDENTIAL_HEADER, previewToken);
    // The storefront API lives under /api/storefront on the store's own host. Pass it through with the tenant
    // headers set, so the BFF can tell which store the request is for. Rewriting it would send it to a page route.
    if (url.pathname.startsWith('/api/storefront/')) {
      return NextResponse.next({ request: { headers: requestHeaders } });
    }
    if (previewAllowed && url.searchParams.has(PREVIEW_QUERY_PARAM)) return enterPreview(request, label, host);
    const res = NextResponse.rewrite(new URL('/tenant/' + label + url.pathname + url.search, request.url), { request: { headers: requestHeaders } });
    // D-078: only a preview is noindex here. A store that is not serving redirects to a page that is noindex itself, and a
    // live store is indexable (the tenant layout also sets robots from the store's status).
    if (hasPreviewCookie) res.headers.set('x-robots-tag', 'noindex');
    if (hasPreviewCookie) {
      res.headers.set('cache-control', PREVIEW_CACHE_CONTROL);
      res.headers.append('vary', 'Cookie');
    }
    return res;
  }

  // theme.<slug>.<root> held the public theme demos, removed in S11-B9d1 (owner decision): an old link goes to the theme's page.
  if (labels.length === 2 && labels[0] === 'theme') {
    const themeSlug = labels[1];
    const known = THEME_MANIFEST.some((t) => t.slug === themeSlug);
    const target = known ? '/themes/' + themeSlug : '/themes';
    // As for www above: in local development the apex is the server's own origin and Next turns that Location into a relative one, which comes
    // back here for ever, so the theme's page is served in place.
    if (rootDomain.includes('localhost')) {
      requestHeaders.set('x-markaz-tier', 'T1');
      requestHeaders.set('x-markaz-kind', 'marketing');
      return NextResponse.rewrite(new URL(target, request.url), { request: { headers: requestHeaders } });
    }
    return redirectTo('https://' + rootDomain + target, 307);
  }

  return new NextResponse(null, { status: 404 });
}
/* @theme-integration-patch:middleware */

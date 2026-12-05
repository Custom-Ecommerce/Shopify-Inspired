/*
 * S11-B9c (D-132): the host's own rules for the platform announcement bar. Pure, no React: the storefront's server layout and its client host share them.
 * What the banner says and whom it reaches is decided by the backend (@markaz/contracts platform-banner); here is only where it may be drawn and how a
 * shopper's "closed" is remembered.
 */

/** The shopper's "closed", kept per version of the banner: a changed banner shows again. */
export const PLATFORM_BANNER_COOKIE = "mz_banner_closed";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

/**
 * Never on checkout, and never on an order's confirmation page. Tracking (/track) shows it. A store page may be seen under the path the middleware
 * rewrote it to (/tenant/<key>/checkout), so that prefix is dropped first.
 */
export function platformBannerHiddenOn(pathname: string): boolean {
  const path = pathname.replace(/^\/tenant\/[^/]+/, "");
  return /^\/(checkout|orders)(\/|$)/.test(path);
}

/** Whether the shopper has closed this very version. A banner that cannot be closed ignores the cookie. */
export function platformBannerClosed(cookieValue: string | undefined, banner: { dismissible: boolean; version: number }): boolean {
  return banner.dismissible && cookieValue === String(banner.version);
}

/** The cookie a click on "close" writes. Host-only (no Domain), so one store's choice is not another's. */
export function platformBannerCloseCookie(version: number, secure: boolean): string {
  return PLATFORM_BANNER_COOKIE + "=" + version + "; Path=/; Max-Age=" + ONE_YEAR_SECONDS + "; SameSite=Lax" + (secure ? "; Secure" : "");
}

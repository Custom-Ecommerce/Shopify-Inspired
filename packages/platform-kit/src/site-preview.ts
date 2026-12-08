/**
 * Sprint 15 phase 3: the preview of the marketing site's DRAFT content. An admin who edits "Site content" clicks Preview; the admin backend mints a short token
 * with the shared secret SITE_CONTENT_PREVIEW_SECRET, the link opens the real marketing page on the storefront with the token in its query string, and the page
 * asks the seller backend for the drafts with the token in a header. The seller backend verifies the token with the same secret and only then answers with drafts.
 * A token proves one thing: an admin console minted it in the last few minutes. It names no admin and no section, and it never opens anything else.
 *
 * Pure apart from node:crypto. Server code only.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** How the token travels from the marketing server to the seller backend. Always a header. */
export const SITE_PREVIEW_HEADER = "x-site-content-preview";
/** The link from the admin console carries the token here. */
export const SITE_PREVIEW_QUERY_PARAM = "t";
/** The purpose is part of what is signed, so a token made for anything else cannot open this preview. */
export const SITE_PREVIEW_PURPOSE = "site-content-preview";
/** Long enough to edit and look, short enough that a leaked link is useless soon after. */
export const SITE_PREVIEW_TTL_SECONDS = 15 * 60;
export const SITE_PREVIEW_SECRET_MIN_LENGTH = 24;

const TOKEN_SHAPE = /^[0-9]{9,12}\.[A-Za-z0-9_-]{16,32}\.[A-Za-z0-9_-]{43}$/;

/** Could this be a token at all? Says nothing about validity: it keeps junk out of headers. */
export function isSitePreviewTokenShape(value: unknown): value is string {
  return typeof value === "string" && value.length <= 120 && TOKEN_SHAPE.test(value);
}

function sign(secret: string, expiresAt: string, nonce: string): string {
  return createHmac("sha256", secret).update(`${SITE_PREVIEW_PURPOSE}.${expiresAt}.${nonce}`).digest("base64url");
}

/** A token valid for SITE_PREVIEW_TTL_SECONDS from `now` (epoch milliseconds). A missing or short secret mints nothing. */
export function mintSitePreviewToken(secret: string | undefined, now: number = Date.now()): string | null {
  if (typeof secret !== "string" || secret.length < SITE_PREVIEW_SECRET_MIN_LENGTH) return null;
  const expiresAt = String(Math.floor(now / 1000) + SITE_PREVIEW_TTL_SECONDS);
  const nonce = randomBytes(12).toString("base64url");
  return `${expiresAt}.${nonce}.${sign(secret, expiresAt, nonce)}`;
}

/** True only for an unexpired token signed with this secret. Never throws. */
export function verifySitePreviewToken(secret: string | undefined, token: unknown, now: number = Date.now()): boolean {
  if (typeof secret !== "string" || secret.length < SITE_PREVIEW_SECRET_MIN_LENGTH) return false;
  if (!isSitePreviewTokenShape(token)) return false;
  const [expiresAt, nonce, signature] = token.split(".") as [string, string, string];
  if (Number(expiresAt) * 1000 < now) return false;
  const expected = Buffer.from(sign(secret, expiresAt, nonce));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

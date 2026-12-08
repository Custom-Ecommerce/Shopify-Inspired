/**
 * Sprint 15 phase 3: the banned-claims rules, in ONE place, used twice.
 *   1. scripts/check-claims.mjs (pnpm check:claims, CI) scans the source for text that says the product does something it does not.
 *   2. The admin backend runs the same rules on the TEXT an admin types into "Site content" before it can be published, so admin-edited marketing
 *      text can never claim what the product does not do.
 * Pure: no I/O. A rule's `scope` is a path pattern for the source scan only (card wording is banned in marketing FILES; the helper that writes it is outside
 * that path). At runtime every rule applies to every text.
 *
 *   wallet-names      JazzCash / EasyPaisa. There is no wallet checkout. They are TRUE only where a seller or an admin RECORDS how money moved (payout method,
 *                     subscription payment, refund method, counter payment): those files are in the allow-list, never the marketing site.
 *   courier-names     TCS, Leopards, Trax, PostEx, BlueEx, M&P, Call Courier. There is no courier integration. True only as a name a seller picks to note on an order.
 *   auto-whatsapp     "automatic WhatsApp", "WhatsApp verification / verified / order checks", "auto-confirm". WhatsApp is a wa.me link a person sends by hand (D-091).
 *   courier-booking   "courier booking", "book shipments". There is no booking.
 *   payment-gateway   "payment gateway", "local payments". There is no JazzCash / EasyPaisa / bank gateway.
 *   social-proof      "trusted by", "10,000+ sellers", "join 500 brands": no counter or proof is shown unless it comes from real data.
 *   placeholder-copy  lorem ipsum, John Doe, Jane Doe.
 *   card-wording      "by card", "card payment(s)", "card checkout", "Stripe". Card checkout is real but depends on the platform's switch, so marketing copy never
 *                     types it: lib/marketing-payments.ts writes it, and only while the switch is on.
 *   coming-soon       "coming soon". Only the integrations list may carry that label (its status field), never free text.
 *   fake-trend        a whole text that is just "+12%" or "-2% vs last month": a trend chip typed by hand instead of computed.
 */

export interface ClaimRule {
  id: string;
  pattern: RegExp;
  why: string;
  /** Source scan only: the rule applies to files whose repo-relative path matches. Absent = every scanned file. */
  scope?: RegExp;
}

/** The marketing site's own files, and the verified copy bundled with the code that the marketing site falls back to (it is marketing text too). */
export const MARKETING_FILE_SCOPE = /^(apps\/storefront\/(app\/\(marketing\)|components\/marketing|content\/marketing)\/|packages\/contracts\/src\/site-content-seed\.ts$)/;

export const CLAIM_RULES: readonly ClaimRule[] = [
  { id: 'wallet-names', pattern: /\b(jazz\s?cash|easy\s?paisa)\b/i, why: 'there is no JazzCash or EasyPaisa checkout' },
  { id: 'courier-names', pattern: /\b(tcs|leopards|trax|postex|blue\s?ex|call\s?courier)\b|(^|[^A-Za-z0-9])M&P(?![A-Za-z0-9])/i, why: 'there is no courier integration or booking' },
  { id: 'auto-whatsapp', pattern: /automatic(ally)?[^.]{0,60}whatsapp|whatsapp[^.]{0,40}automatic|whatsapp\s+(verification|verified|order\s+checks?|checks?)\b|auto[-\s]?confirm/i, why: 'WhatsApp is a link a person sends by hand, never automatic' },
  { id: 'courier-booking', pattern: /courier\s+booking|\bbook(ing)?\s+(a\s+|your\s+)?(domestic\s+)?(shipments?|couriers?|parcels?)\b/i, why: 'there is no courier booking' },
  { id: 'payment-gateway', pattern: /payment\s+gateways?|local\s+payments?\b/i, why: 'there is no payment gateway for local payments' },
  { id: 'social-proof', pattern: /trusted\s+by\b|\bjoin(ed)?\s+(over\s+|more\s+than\s+)?\d|\b\d[\d,]*\+\s*(happy\s+)?(sellers|merchants|brands|stores|customers)\b/i, why: 'no counter or proof may be typed by hand' },
  { id: 'placeholder-copy', pattern: /lorem\s+ipsum|\bjohn\s+doe\b|\bjane\s+doe\b/i, why: 'placeholder text' },
  {
    id: 'card-wording',
    scope: MARKETING_FILE_SCOPE,
    pattern: /\b(by|with|pay(ing)?)\s+(a\s+)?(credit\s+|debit\s+)?cards?\b|\bcards?\s+(payments?|checkout)\b|\b(credit|debit)\s+cards?\b|\bstripe\b/i,
    why: 'card payment depends on the platform switch: marketing copy gets it only from lib/marketing-payments.ts, never typed by hand',
  },
  { id: 'coming-soon', scope: MARKETING_FILE_SCOPE, pattern: /\bcoming\s+soon\b/i, why: 'a feature that is not built is not mentioned: only the integrations list may say "coming soon", from its status field' },
  { id: 'fake-trend', pattern: /^\s*[+−-]\s?\d+(\.\d+)?%(\s+(vs|from)\b.*)?\s*$/i, why: 'a trend chip typed by hand instead of computed from real data' },
];

export interface ClaimHit {
  rule: string;
  why: string;
  /** The words that matched, as typed. */
  match: string;
}

/** Every banned claim in one text. `skip` names rules not to apply (the integrations list may name a roadmap wallet or courier, with the status coming_soon). */
export function findClaims(text: string, skip: readonly string[] = []): ClaimHit[] {
  const hits: ClaimHit[] = [];
  for (const rule of CLAIM_RULES) {
    if (skip.includes(rule.id)) continue;
    const found = rule.pattern.exec(text);
    if (found !== null) hits.push({ rule: rule.id, why: rule.why, match: found[0].trim().slice(0, 60) });
  }
  return hits;
}

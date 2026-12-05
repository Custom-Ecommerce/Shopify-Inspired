import { z } from 'zod';

/**
 * S11-B9c (D-132): the platform's ONE announcement bar on seller storefronts. It is one optional object (`storefrontBanner`) in the platform settings
 * document, written only by an owner-level admin (PUT /api/admin/storefront-banner) and read by the storefront through the seller backend
 * (GET /api/storefront/v1/stores/:id/platform-banner). Admin and seller backend share one database (D-106), so nothing is synced.
 *
 * Everything that decides what a shopper sees is here, pure and shared: the admin console, the admin backend and the seller backend use the same rules.
 * Text is plain (no HTML). A link is https or a path on the store itself.
 */

export const PLATFORM_BANNER_TEXT_MAX = 90;
export const PLATFORM_BANNER_BUTTON_MAX = 30;
export const PLATFORM_BANNER_LINK_MAX = 300;
export const PLATFORM_BANNER_REASON_MAX = 300;
export const PLATFORM_BANNER_PLANS_MAX = 20;

export const PLATFORM_BANNER_STYLES = ['info', 'promo'] as const;
export type PlatformBannerStyle = (typeof PLATFORM_BANNER_STYLES)[number];

export const PLATFORM_BANNER_AUDIENCE_MODES = ['all', 'plans'] as const;
export type PlatformBannerAudienceMode = (typeof PLATFORM_BANNER_AUDIENCE_MODES)[number];

/** The same shape as a subscription plan key (a slug). Repeated here so this file stays bundleable on its own. */
const PLAN_KEY = /^[a-z0-9][a-z0-9_-]{0,39}$/;

const NO_HTML = /[<>]/;
/** Control characters, and the invisible marks that can reorder or hide text (bidirectional overrides and isolates, zero width space, byte order mark). */
const UNSAFE_CHARACTERS = /[\u0000-\u001F\u007F-\u009F​‪-‮⁦-⁩﻿]/g;

/** One line of plain text: unsafe characters become spaces, runs of space one space, trimmed. */
export function cleanBannerText(value: string): string {
  return value.replace(UNSAFE_CHARACTERS, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * A link the bar may carry: a full https address with no user name or password, or a path on the store itself ("/products").
 * "//host" and a backslash are refused: a browser reads both as another site.
 */
export function isSafeBannerLink(value: string): boolean {
  if (value.length === 0 || value.length > PLATFORM_BANNER_LINK_MAX) return false;
  if (/[\s\\<>"'`]/.test(value) || value.search(UNSAFE_CHARACTERS) !== -1) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  if (!/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname !== '' && url.username === '' && url.password === '';
  } catch {
    return false;
  }
}

export const PLATFORM_BANNER_LINK_MESSAGE = 'Enter a link that starts with https:// or a page of the store such as /products';

/** Optional plain text: missing, null and blank all mean "none". */
const optionalText = (max: number, label: string) =>
  z
    .union([z.null(), z.string()])
    .transform((value) => (value === null ? '' : cleanBannerText(value)))
    .pipe(z.string().max(max, label + ' can be at most ' + max + ' characters').refine((value) => !NO_HTML.test(value), label + ' cannot contain < or >'))
    .transform((value) => (value === '' ? null : value));

const optionalInstant = z
  .union([z.null(), z.literal(''), z.string().datetime({ offset: true, message: 'Enter a date and time' })])
  .transform((value) => (value === null || value === '' ? null : new Date(value).toISOString()));

const audienceSchema = z
  .object({
    mode: z.enum(PLATFORM_BANNER_AUDIENCE_MODES),
    planKeys: z.array(z.string().regex(PLAN_KEY, 'Unknown plan')).max(PLATFORM_BANNER_PLANS_MAX),
  })
  .strict()
  .transform((audience) => ({ mode: audience.mode, planKeys: audience.mode === 'plans' ? [...new Set(audience.planKeys)].sort() : [] }));

/**
 * What a shopper can see. Only a change here raises the banner's version, so a bar a shopper closed comes back for a new message and not because the
 * switch, the dates, the audience or the close option changed.
 */
export const PLATFORM_BANNER_VISIBLE_FIELDS = ['textEn', 'textUr', 'linkUrl', 'buttonEn', 'buttonUr', 'style', 'scroll'] as const;

/** What a save sends: the whole banner, the revision it was loaded at (a clash is refused) and why. */
export const platformBannerUpdateRequestSchema = z
  .object({
    enabled: z.boolean(),
    textEn: optionalText(PLATFORM_BANNER_TEXT_MAX, 'The English message').transform((value) => value ?? ''),
    textUr: optionalText(PLATFORM_BANNER_TEXT_MAX, 'The Urdu message'),
    linkUrl: z
      .union([z.null(), z.string()])
      .transform((value) => (value === null ? '' : value.trim()))
      .refine((value) => value === '' || isSafeBannerLink(value), PLATFORM_BANNER_LINK_MESSAGE)
      .transform((value) => (value === '' ? null : value)),
    buttonEn: optionalText(PLATFORM_BANNER_BUTTON_MAX, 'The button label'),
    buttonUr: optionalText(PLATFORM_BANNER_BUTTON_MAX, 'The Urdu button label'),
    style: z.enum(PLATFORM_BANNER_STYLES),
    scroll: z.boolean(),
    startsAt: optionalInstant,
    endsAt: optionalInstant,
    audience: audienceSchema,
    dismissible: z.boolean(),
    revision: z.number().int().min(0),
    reason: z
      .string()
      .trim()
      .min(1, 'Enter a reason for the change')
      .max(PLATFORM_BANNER_REASON_MAX, 'The reason can be at most ' + PLATFORM_BANNER_REASON_MAX + ' characters'),
  })
  .strict()
  .superRefine((banner, context) => {
    const issue = (path: string, message: string) => context.addIssue({ code: 'custom', path: [path], message });
    if (banner.enabled && banner.textEn === '') issue('textEn', 'Write the English message before turning the banner on');
    if (banner.linkUrl !== null && banner.buttonEn === null) issue('buttonEn', 'Write the button label for the link');
    if (banner.linkUrl === null && (banner.buttonEn !== null || banner.buttonUr !== null)) issue('linkUrl', 'Add the link the button opens, or clear the label');
    if (banner.startsAt !== null && banner.endsAt !== null && Date.parse(banner.endsAt) <= Date.parse(banner.startsAt)) issue('endsAt', 'The end must be after the start');
    if (banner.audience.mode === 'plans' && banner.audience.planKeys.length === 0) issue('audience', 'Choose at least one plan');
  });
export type PlatformBannerUpdateRequest = z.input<typeof platformBannerUpdateRequestSchema>;
export type PlatformBannerUpdate = z.output<typeof platformBannerUpdateRequestSchema>;

/** The banner as the admin console reads it (and as it is stored). */
export const platformBannerSchema = z.object({
  enabled: z.boolean(),
  textEn: z.string(),
  textUr: z.string().nullable(),
  linkUrl: z.string().nullable(),
  buttonEn: z.string().nullable(),
  buttonUr: z.string().nullable(),
  style: z.enum(PLATFORM_BANNER_STYLES),
  scroll: z.boolean(),
  startsAt: z.string().nullable(),
  endsAt: z.string().nullable(),
  audience: z.object({ mode: z.enum(PLATFORM_BANNER_AUDIENCE_MODES), planKeys: z.array(z.string()) }),
  dismissible: z.boolean(),
  /** One more each time what a shopper sees changes (PLATFORM_BANNER_VISIBLE_FIELDS); a shopper's "closed" is kept per version. */
  version: z.number().int().min(0),
  /** One more on every save: two operators cannot overwrite each other. 0: never saved. Never sent to a storefront. */
  revision: z.number().int().min(0),
});
export type PlatformBanner = z.output<typeof platformBannerSchema>;

export const DEFAULT_PLATFORM_BANNER: PlatformBanner = Object.freeze({
  enabled: false,
  textEn: '',
  textUr: null,
  linkUrl: null,
  buttonEn: null,
  buttonUr: null,
  style: 'info',
  scroll: false,
  startsAt: null,
  endsAt: null,
  audience: { mode: 'all', planKeys: [] },
  dismissible: true,
  version: 0,
  revision: 0,
}) as PlatformBanner;

const asRecord = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {});
const textOf = (value: unknown, max: number): string | null => {
  if (typeof value !== 'string') return null;
  const text = cleanBannerText(value);
  return text === '' || text.length > max || NO_HTML.test(text) ? null : text;
};
const instantOf = (value: unknown): string | null => {
  const date = value instanceof Date ? value : typeof value === 'string' && value !== '' ? new Date(value) : null;
  return date === null || Number.isNaN(date.getTime()) ? null : date.toISOString();
};
/** A date that is stored but cannot be read must never widen when the banner shows. */
const unreadableDate = (value: unknown): boolean => value !== undefined && value !== null && value !== '' && instantOf(value) === null;

/**
 * The stored object read defensively: nothing stored, or a value nobody could have saved, reads as its safe default. A banner with an unreadable
 * date or an unusable audience reads as switched off (fail closed).
 */
export function readStoredPlatformBanner(raw: unknown): PlatformBanner {
  const stored = asRecord(raw);
  const audience = asRecord(stored.audience);
  const planKeys = Array.isArray(audience.planKeys) ? audience.planKeys.filter((key): key is string => typeof key === 'string' && PLAN_KEY.test(key)) : [];
  const mode: PlatformBannerAudienceMode = audience.mode === 'plans' ? 'plans' : 'all';
  const broken =
    unreadableDate(stored.startsAt) ||
    unreadableDate(stored.endsAt) ||
    (audience.mode !== undefined && audience.mode !== 'all' && audience.mode !== 'plans') ||
    (mode === 'plans' && planKeys.length === 0);
  const link = typeof stored.linkUrl === 'string' && isSafeBannerLink(stored.linkUrl) ? stored.linkUrl : null;
  const buttonEn = link === null ? null : textOf(stored.buttonEn, PLATFORM_BANNER_BUTTON_MAX);
  const counter = (value: unknown): number => (typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 0);
  const version = counter(stored.version);
  return {
    enabled: stored.enabled === true && !broken,
    textEn: textOf(stored.textEn, PLATFORM_BANNER_TEXT_MAX) ?? '',
    textUr: textOf(stored.textUr, PLATFORM_BANNER_TEXT_MAX),
    linkUrl: link,
    buttonEn,
    buttonUr: link === null ? null : textOf(stored.buttonUr, PLATFORM_BANNER_BUTTON_MAX),
    style: stored.style === 'promo' ? 'promo' : 'info',
    scroll: stored.scroll === true,
    startsAt: instantOf(stored.startsAt),
    endsAt: instantOf(stored.endsAt),
    audience: { mode, planKeys: mode === 'plans' ? planKeys : [] },
    dismissible: stored.dismissible !== false,
    version,
    revision: counter(stored.revision),
  };
}

/** Where the banner is in its life now, for the console's status line and the public read. */
export type PlatformBannerState = 'off' | 'scheduled' | 'live' | 'ended';

export function platformBannerState(banner: PlatformBanner, now: Date): PlatformBannerState {
  if (!banner.enabled || banner.textEn === '') return 'off';
  if (banner.endsAt !== null && now.getTime() >= Date.parse(banner.endsAt)) return 'ended';
  if (banner.startsAt !== null && now.getTime() < Date.parse(banner.startsAt)) return 'scheduled';
  return 'live';
}

/** Whether the audience takes a store whose owner is on this plan. A plan that could not be read (null) is only taken by "all". */
export function platformBannerReaches(banner: PlatformBanner, planKey: string | null): boolean {
  if (banner.audience.mode === 'all') return true;
  return planKey !== null && banner.audience.planKeys.includes(planKey);
}

/** All a storefront is told: what to draw, nothing about the audience, the dates, the switch or who changed it. */
export const publicPlatformBannerSchema = z
  .object({
    textEn: z.string().min(1).max(PLATFORM_BANNER_TEXT_MAX),
    textUr: z.string().max(PLATFORM_BANNER_TEXT_MAX).nullable(),
    linkUrl: z.string().max(PLATFORM_BANNER_LINK_MAX).refine(isSafeBannerLink, PLATFORM_BANNER_LINK_MESSAGE).nullable(),
    buttonEn: z.string().max(PLATFORM_BANNER_BUTTON_MAX).nullable(),
    buttonUr: z.string().max(PLATFORM_BANNER_BUTTON_MAX).nullable(),
    style: z.enum(PLATFORM_BANNER_STYLES),
    scroll: z.boolean(),
    dismissible: z.boolean(),
    version: z.number().int().min(0),
  })
  .strict();
export type PublicPlatformBanner = z.output<typeof publicPlatformBannerSchema>;

export const publicPlatformBannerResponseSchema = z.object({ data: publicPlatformBannerSchema.nullable() });
export type PublicPlatformBannerResponse = z.output<typeof publicPlatformBannerResponseSchema>;

export function toPublicPlatformBanner(banner: PlatformBanner): PublicPlatformBanner {
  return {
    textEn: banner.textEn,
    textUr: banner.textUr,
    linkUrl: banner.buttonEn === null ? null : banner.linkUrl,
    buttonEn: banner.linkUrl === null ? null : banner.buttonEn,
    buttonUr: banner.linkUrl === null || banner.buttonEn === null ? null : banner.buttonUr,
    style: banner.style,
    scroll: banner.scroll,
    dismissible: banner.dismissible,
    version: banner.version,
  };
}

/** How many live (active) stores an audience would take. byPlan is null when the plans could not be counted. */
export const platformBannerReachSchema = z.object({
  stores: z.number().int().min(0),
  byPlan: z.record(z.string(), z.number().int().min(0)).nullable(),
});
export type PlatformBannerReach = z.output<typeof platformBannerReachSchema>;

/** The number of stores an audience takes, or null when it cannot be said. */
export function platformBannerReachCount(reach: PlatformBannerReach, audience: PlatformBanner['audience']): number | null {
  if (audience.mode === 'all') return reach.stores;
  if (reach.byPlan === null) return null;
  const byPlan = reach.byPlan;
  return [...new Set(audience.planKeys)].reduce((sum, key) => sum + (byPlan[key] ?? 0), 0);
}

export const adminPlatformBannerResponseSchema = z.object({
  banner: platformBannerSchema,
  state: z.enum(['off', 'scheduled', 'live', 'ended']),
  reach: platformBannerReachSchema,
  /** The active plans an audience can be made of. */
  plans: z.array(z.object({ key: z.string(), name: z.string() })),
  canEdit: z.boolean(),
  updatedAt: z.string().nullable(),
  updatedBy: z.string().nullable(),
});
export type AdminPlatformBannerResponse = z.output<typeof adminPlatformBannerResponseSchema>;

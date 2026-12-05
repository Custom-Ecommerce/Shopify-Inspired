import { z } from 'zod';
import { normalizePhoneE164 } from './checkout';
import { storePosSettingsSchema, storePosUpdateSchema } from './pos';
import { storeTaxReadSchema, storeTaxUpdateSchema } from './tax';
import { storeThemeConfigUpdateSchema } from './theme-config';

/*
 * Sprint 4 EP-04 (D-094, D-088): the store settings a seller saves with ONE PATCH /api/stores/:id, the shape the
 * settings screen reads back, the readiness checklist and go-live. Amounts are whole rupees. Text is plain: no HTML.
 * The slug is not here on purpose: it cannot change after creation (the update schema is strict, so a sent slug is a
 * 400 that names the field).
 */

// ------------------------------------------------------------------------------------------------- shared city list

/**
 * The shared Pakistan city list (the delivery overrides are keyed by it). The checkout city is free text, so a shopper's
 * city is matched to an entry with cityKey(): case, spaces and dots do not matter.
 */
export const PAKISTAN_CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Hyderabad', 'Gujranwala',
  'Sialkot', 'Sargodha', 'Bahawalpur', 'Sukkur', 'Larkana', 'Sheikhupura', 'Rahim Yar Khan', 'Jhang', 'Dera Ghazi Khan', 'Gujrat',
  'Sahiwal', 'Wah Cantt', 'Mardan', 'Kasur', 'Okara', 'Mingora', 'Nawabshah', 'Chiniot', 'Kotri', 'Kamoke',
  'Hafizabad', 'Sadiqabad', 'Mirpur Khas', 'Burewala', 'Kohat', 'Khanewal', 'Dera Ismail Khan', 'Turbat', 'Muzaffargarh', 'Abbottabad',
  'Mandi Bahauddin', 'Shikarpur', 'Jacobabad', 'Jhelum', 'Khanpur', 'Khairpur', 'Khuzdar', 'Pakpattan', 'Hub', 'Daska',
  'Gojra', 'Muridke', 'Bahawalnagar', 'Samundri', 'Tando Allahyar', 'Tando Adam', 'Jaranwala', 'Chishtian', 'Muzaffarabad', 'Attock',
  'Vehari', 'Kot Abdul Malik', 'Ferozwala', 'Chakwal', 'Gujranwala Cantonment', 'Kamalia', 'Umerkot', 'Ahmedpur East', 'Kot Addu', 'Wazirabad',
  'Mansehra', 'Layyah', 'Mirpur', 'Swabi', 'Chaman', 'Taxila', 'Nowshera', 'Khushab', 'Shahdadkot', 'Mianwali',
  'Gilgit', 'Skardu', 'Gwadar', 'Charsadda', 'Haripur', 'Bannu', 'Murree', 'Thatta', 'Badin', 'Ghotki',
] as const;
export type PakistanCity = (typeof PAKISTAN_CITIES)[number];

/** The form a city is compared in: lower case, single spaces, no dots. */
export function cityKey(value: string): string {
  return value.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
}

const CITY_BY_KEY: ReadonlyMap<string, PakistanCity> = new Map(PAKISTAN_CITIES.map((city) => [cityKey(city), city]));

/** The list entry a typed city matches, or null. */
export function matchPakistanCity(value: unknown): PakistanCity | null {
  return typeof value === 'string' ? (CITY_BY_KEY.get(cityKey(value)) ?? null) : null;
}

// ------------------------------------------------------------------------------------------------------- building blocks

const NO_HTML = /[<>]/;

/** One line of plain text: controls become spaces, runs of space one space; < and > (HTML) are refused. */
function plainLine(max: number, label: string) {
  return z
    .string()
    .transform((value) => value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim())
    .pipe(z.string().max(max, label + ' can be at most ' + max + ' characters').refine((value) => !NO_HTML.test(value), label + ' cannot contain < or >'));
}

/** Several lines of plain text (a description): line breaks kept, other controls removed, no HTML. */
function plainText(max: number, label: string) {
  return z
    .string()
    .transform((value) => value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim())
    .pipe(z.string().max(max, label + ' can be at most ' + max + ' characters').refine((value) => !NO_HTML.test(value), label + ' cannot contain < or >'));
}

/** Optional text: an empty string clears it (null). */
const clearable = <T extends z.ZodType<string>>(schema: T) => z.union([z.literal(''), z.null(), schema]).transform((value) => (value === '' || value === null ? null : (value as string)));

const PHONE_MESSAGE = 'Enter a valid mobile number, for example 0300 1234567';

/** The shared Pakistani mobile rule, stored as +923xxxxxxxxx; empty clears it. */
const phoneSchema = z
  .union([z.literal(''), z.null(), z.string().max(32)])
  .transform((value, context) => {
    if (value === '' || value === null) return null;
    const phone = normalizePhoneE164(value);
    if (phone === null) {
      context.addIssue({ code: 'custom', message: PHONE_MESSAGE });
      return z.NEVER;
    }
    return phone;
  });

const emailSchema = clearable(z.string().trim().toLowerCase().max(254).email('Enter a valid email address'));

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
/** A reference to one of the store's own Media records (the upload routes create them); null removes it. */
const mediaRefSchema = z.union([z.null(), z.string().regex(OBJECT_ID, 'must be a media id')]);

/** A link on a known social site, https only. */
function socialUrl(hosts: readonly string[], label: string) {
  return clearable(
    z
      .string()
      .trim()
      .max(300, label + ' link is too long')
      .url(label + ' must be a full link starting with https://')
      .refine((value) => {
        try {
          const url = new URL(value);
          const host = url.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
          return url.protocol === 'https:' && hosts.some((allowed) => host === allowed || host.endsWith('.' + allowed));
        } catch {
          return false;
        }
      }, label + ' must be an https link on ' + hosts.join(' or ')),
  );
}

/** Whole rupees, 0 to 100,000. */
const rupees = (label: string) =>
  z.number({ error: label + ' must be a number' }).int(label + ' must be whole rupees').min(0, label + ' cannot be negative').max(100_000, label + ' is too large');

// ------------------------------------------------------------------------------------------------------- the PATCH body

export const STORE_NAME_MAX = 80;
export const STORE_DESCRIPTION_MAX = 1000;
export const STORE_SEO_TITLE_MAX = 70;
export const STORE_SEO_DESCRIPTION_MAX = 160;
export const STORE_DELIVERY_ESTIMATE_MAX = 60;
export const STORE_CITY_RATES_MAX = 100;

export const storeProfileUpdateSchema = z
  .object({
    name: plainLine(STORE_NAME_MAX, 'name').pipe(z.string().min(2, 'name must be at least 2 characters')),
    description: clearable(plainText(STORE_DESCRIPTION_MAX, 'description')),
    contactPhone: phoneSchema,
    whatsappNumber: phoneSchema,
    contactEmail: emailSchema,
    address: clearable(plainLine(300, 'address')),
    city: clearable(plainLine(60, 'city')),
  })
  .partial()
  .strict();

export const storeBrandingUpdateSchema = z.object({ logo: mediaRefSchema, banner: mediaRefSchema }).partial().strict();

// ------------------------------------------------------------------------------------------------- store content (S11-B9a)

export const STORE_TAGLINE_MAX = 120;
export const STORE_ABOUT_TITLE_MAX = 80;
export const STORE_ABOUT_TEXT_MAX = 2000;
export const STORE_OPENING_HOURS_MAX = 120;
export const STORE_FOOTER_NOTE_MAX = 200;
/** A favicon is a square PNG or WebP of at least this many pixels a side (the backend checks the stored picture). */
export const STORE_FAVICON_MIN_SIZE = 180;
export const STORE_FAVICON_TYPES = ['image/png', 'image/webp'] as const;

/**
 * S11-B9a (D-130): the words and pictures of a storefront that do not belong to one theme, kept in store.storefront.content so they survive a theme
 * change. Plain text only (no < or >); an empty value clears the field. A store that never saved any of them shows nothing in their place.
 */
export const storeContentUpdateSchema = z
  .object({
    tagline: clearable(plainLine(STORE_TAGLINE_MAX, 'the tagline')),
    favicon: mediaRefSchema,
    aboutTitle: clearable(plainLine(STORE_ABOUT_TITLE_MAX, 'the About title')),
    aboutText: clearable(plainText(STORE_ABOUT_TEXT_MAX, 'the About text')),
    aboutImage: mediaRefSchema,
    openingHours: clearable(plainLine(STORE_OPENING_HOURS_MAX, 'the opening hours')),
    footerNote: clearable(plainLine(STORE_FOOTER_NOTE_MAX, 'the footer note')),
  })
  .partial()
  .strict();
export type StoreContentUpdate = z.output<typeof storeContentUpdateSchema>;
export type StoreContentKey = keyof StoreContentUpdate;
/** Every content field, for the writer and the tolerant reader. */
export const STORE_CONTENT_KEYS = Object.keys(storeContentUpdateSchema.shape) as StoreContentKey[];

export const storeSocialUpdateSchema = z
  .object({
    facebook: socialUrl(['facebook.com', 'fb.com'], 'Facebook'),
    instagram: socialUrl(['instagram.com'], 'Instagram'),
    tiktok: socialUrl(['tiktok.com'], 'TikTok'),
    whatsapp: socialUrl(['wa.me', 'whatsapp.com'], 'WhatsApp'),
  })
  .partial()
  .strict();

export const storeSeoUpdateSchema = z
  .object({
    title: clearable(plainLine(STORE_SEO_TITLE_MAX, 'SEO title')),
    description: clearable(plainLine(STORE_SEO_DESCRIPTION_MAX, 'SEO description')),
    image: mediaRefSchema,
  })
  .partial()
  .strict();

export const deliveryCityRateSchema = z
  .object({
    city: z.string().refine((value) => matchPakistanCity(value) !== null, 'choose a city from the list').transform((value) => matchPakistanCity(value) as PakistanCity),
    rate: rupees('the city rate'),
  })
  .strict();

export const storeDeliveryUpdateSchema = z
  .object({
    defaultRate: rupees('the delivery rate'),
    /** Delivery is free when the item subtotal AFTER discount reaches this. null: no free-delivery offer. */
    freeOver: z.union([z.null(), rupees('the free-delivery amount')]),
    cityRates: z
      .array(deliveryCityRateSchema)
      .max(STORE_CITY_RATES_MAX, 'at most ' + STORE_CITY_RATES_MAX + ' cities')
      .refine((rows) => new Set(rows.map((row) => row.city)).size === rows.length, 'each city can have one rate'),
    estimate: clearable(plainLine(STORE_DELIVERY_ESTIMATE_MAX, 'the delivery estimate')),
  })
  .partial()
  .strict();

export const storePaymentsUpdateSchema = z.object({ codEnabled: z.boolean(), cardEnabled: z.boolean() }).partial().strict();

export const PAYOUT_METHODS = ['bank', 'jazzcash', 'easypaisa'] as const;
export type PayoutMethod = (typeof PAYOUT_METHODS)[number];

/** D-088: where the platform pays the seller. Bank needs a bank name and an IBAN or account number; wallets a mobile number. */
export const payoutDetailsSchema = z
  .object({
    method: z.enum(PAYOUT_METHODS, { error: 'choose bank, jazzcash or easypaisa' }),
    accountTitle: plainLine(100, 'account title').pipe(z.string().min(2, 'account title is required')),
    accountNumber: z
      .string()
      .transform((value) => value.replace(/[\s-]/g, '').toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9]{8,34}$/, 'account number or IBAN must be 8 to 34 letters and digits')),
    bankName: clearable(plainLine(80, 'bank name')).default(null),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.method === 'bank' && value.bankName === null) context.addIssue({ code: 'custom', path: ['bankName'], message: 'bank name is required for a bank transfer' });
    if (value.method !== 'bank' && !/^(03\d{9}|923\d{9})$/.test(value.accountNumber)) {
      context.addIssue({ code: 'custom', path: ['accountNumber'], message: 'a ' + value.method + ' account is the 11-digit mobile number, for example 03001234567' });
    }
  });
export type PayoutDetails = z.output<typeof payoutDetailsSchema>;

// ---------------------------------------------------------------------------------------------------- message overrides

export const WHATSAPP_TEMPLATE_MAX = 500;
export const EMAIL_FOOTER_MAX = 300;

/**
 * Sprint 4 EP-07.US02.T02: the names a seller's own WhatsApp text may use, written {name}. They are the variables of the
 * three order-status templates the seller can message about (confirmed, dispatched, delivered).
 */
export const MESSAGE_VARIABLES = ['storeName', 'customerName', 'orderNumber', 'courier', 'trackingNumber', 'trackingLink'] as const;
export type MessageVariable = (typeof MESSAGE_VARIABLES)[number];

const MESSAGE_PLACEHOLDER = /\{\s*([A-Za-z][A-Za-z0-9_]*)\s*\}/g;

/** The {names} a seller's text uses that are not in MESSAGE_VARIABLES, each once. */
export function unknownMessageVariables(text: string): string[] {
  const unknown = new Set<string>();
  for (const match of text.matchAll(MESSAGE_PLACEHOLDER)) {
    if (!(MESSAGE_VARIABLES as readonly string[]).includes(match[1]!)) unknown.add(match[1]!);
  }
  return [...unknown];
}

const whatsappTemplateText = plainText(WHATSAPP_TEMPLATE_MAX, 'the WhatsApp message').superRefine((value, context) => {
  const unknown = unknownMessageVariables(value);
  if (unknown.length > 0) {
    context.addIssue({
      code: 'custom',
      message: 'unknown variable {' + unknown[0] + '}; use only ' + MESSAGE_VARIABLES.map((name) => '{' + name + '}').join(', '),
    });
  }
});

/** The seller's own words: a WhatsApp text that replaces the default status text, and a footer for the order emails. Empty clears. */
export const storeMessagesUpdateSchema = z
  .object({
    whatsappTemplate: clearable(whatsappTemplateText),
    emailFooter: clearable(plainText(EMAIL_FOOTER_MAX, 'the email footer')),
    /** Sprint 5 EP-28 (D-107): the optional automatic email about a cart left behind. Off unless the seller turns it on. */
    abandonedCartEmail: z.boolean(),
  })
  .partial()
  .strict();

// ---------------------------------------------------------------------------------------------------- fraud (Sprint 5 EP-11)


export const COD_CONFIRMATION_MODES = ['off', 'flagged', 'all'] as const;
export type CodConfirmationMode = (typeof COD_CONFIRMATION_MODES)[number];

export const FLAGGED_CITIES_MAX = 30;
export const FLAG_RETURNS_MIN = 1;
export const FLAG_RETURNS_MAX = 10;
/** The largest order value a rule can name, whole rupees. */
export const FLAG_ORDER_VALUE_MAX = 10_000_000;

export interface RiskRules {
  /** An order whose total is above this many rupees is flagged. null: no such rule. */
  flagOrderValueAbove: number | null;
  /** Canonical names from the shared city list. */
  flaggedCities: string[];
  /** A customer with at least this many returns is flagged. null: no such rule. */
  flagReturnsAtLeast: number | null;
}

export interface FraudSettings {
  codConfirmation: CodConfirmationMode;
  riskRules: RiskRules;
}

export const DEFAULT_FRAUD_SETTINGS: FraudSettings = {
  codConfirmation: 'off',
  riskRules: { flagOrderValueAbove: null, flaggedCities: [], flagReturnsAtLeast: null },
};

const orderValueRule = z.union([
  z.null(),
  z
    .number({ error: 'the order value must be a number' })
    .int('the order value must be whole rupees')
    .min(1, 'the order value must be at least 1')
    .max(FLAG_ORDER_VALUE_MAX, 'the order value is too large'),
]);

const returnsRule = z.union([
  z.null(),
  z
    .number({ error: 'the number of returns must be a number' })
    .int('the number of returns must be a whole number')
    .min(FLAG_RETURNS_MIN, 'the number of returns must be at least ' + FLAG_RETURNS_MIN)
    .max(FLAG_RETURNS_MAX, 'the number of returns can be at most ' + FLAG_RETURNS_MAX),
]);

/** Up to 30 cities from the shared list (matched with matchPakistanCity), each once; stored as the canonical name. */
const flaggedCitiesRule = z
  .array(
    z
      .string({ error: 'a city must be text' })
      .refine((value) => matchPakistanCity(value) !== null, 'choose a city from the list')
      .transform((value) => matchPakistanCity(value) as string),
  )
  .max(FLAGGED_CITIES_MAX, 'at most ' + FLAGGED_CITIES_MAX + ' cities')
  .refine((rows) => new Set(rows).size === rows.length, 'each city can be listed once');

export const riskRulesUpdateSchema = z
  .object({ flagOrderValueAbove: orderValueRule, flaggedCities: flaggedCitiesRule, flagReturnsAtLeast: returnsRule })
  .partial()
  .strict();

/** The settings group 'fraud' of PATCH /api/stores/:id. Strict: an unknown field is a 400 that names it. */
export const storeFraudUpdateSchema = z
  .object({
    codConfirmation: z.enum(COD_CONFIRMATION_MODES, { error: 'choose off, flagged or all' }),
    riskRules: riskRulesUpdateSchema,
  })
  .partial()
  .strict();
export type StoreFraudUpdate = z.output<typeof storeFraudUpdateSchema>;

/** The group as the settings screen reads it. */
export const storeFraudSchema = z.object({
  codConfirmation: z.enum(COD_CONFIRMATION_MODES),
  riskRules: z.object({
    flagOrderValueAbove: z.number().int().nullable(),
    flaggedCities: z.array(z.string()),
    flagReturnsAtLeast: z.number().int().nullable(),
  }),
});

/** 422 on PATCH /api/stores/:id: the store would be card only on a theme whose checkout cannot take a card payment (SB-11, V-06). */
export const CARD_CHECKOUT_UNSUPPORTED_BY_THEME = 'CARD_CHECKOUT_UNSUPPORTED_BY_THEME';

/**
 * 422 on PATCH /api/stores/:id (Sprint 7, D-115): the theme exists but a seller cannot choose it (hidden, coming soon or archived). A slug the
 * platform has never heard of stays a 400. Field: theme.activeTheme.
 */
export const THEME_NOT_AVAILABLE = 'THEME_NOT_AVAILABLE';
export const THEME_NOT_AVAILABLE_MESSAGE = 'This theme is not available yet. Choose another theme.';

/** The sentences the seller sees for it; the server, the Payments tab and the Theme tab use these. */
export const CARD_CHECKOUT_UNSUPPORTED_MESSAGE = 'This theme cannot take card payments yet, so cash on delivery has to stay on. Choose the Stiletto theme to accept card only.';
export const CARD_CHECKOUT_UNSUPPORTED_THEME_MESSAGE = 'This theme cannot take card payments yet. Turn cash on delivery on first, or choose the Stiletto theme.';

/**
 * 422 on PATCH /api/stores/:id (Sprint 5, D-107): the save would leave the store with no payment method a shopper can use, that is
 * cash on delivery off while card is not available (the platform switch is off, or Stripe is not set up). Field: payments.
 */
export const NO_USABLE_PAYMENT_METHOD = 'NO_USABLE_PAYMENT_METHOD';
export const NO_USABLE_PAYMENT_METHOD_MESSAGE = 'Cash on delivery has to stay on: card payments are not available yet, so shoppers would have no way to pay.';

// ---------------------------------------------------------------------------------------------------- returns (Sprint 5 EP-13)

export const RETURN_WINDOW_DAYS_DEFAULT = 7;
export const RETURN_WINDOW_DAYS_MAX = 30;

/** The settings group 'returns': how many days after delivery a shopper may ask for a return. 0 means the store takes no returns. */
export const storeReturnsUpdateSchema = z
  .object({
    returnWindowDays: z
      .number({ error: 'the return window must be a number' })
      .int('the return window must be a whole number of days')
      .min(0, 'the return window cannot be negative')
      .max(RETURN_WINDOW_DAYS_MAX, 'the return window can be at most ' + RETURN_WINDOW_DAYS_MAX + ' days'),
  })
  .partial()
  .strict();
export const storeReturnsSchema = z.object({ returnWindowDays: z.number().int().min(0).max(RETURN_WINDOW_DAYS_MAX) });

// ---------------------------------------------------------------------------------------------------- custom domain (Sprint 7, S7-B6)

/**
 * The settings group 'domain': redirect the store's platform address (<slug>.<root>) to its verified custom domain. OFF by default. It only has an effect while
 * the domain is verified and the store is live; saving it earlier is allowed and does nothing until then.
 */
export const storeDomainUpdateSchema = z.object({ redirectToCustomDomain: z.boolean({ error: 'redirectToCustomDomain must be true or false' }) }).partial().strict();
export const storeDomainSettingsSchema = z.object({ redirectToCustomDomain: z.boolean() });

export const storeThemeUpdateSchema = z.object({ activeTheme: z.string().regex(/^[a-z0-9-]{2,40}$/, 'choose a theme from the list') }).strict();

/**
 * PATCH /api/stores/:id. Every group is optional and so is every field in it; at least one must be sent. payout null
 * removes the payout details.
 */
export const storeSettingsUpdateSchema = z
  .object({
    profile: storeProfileUpdateSchema,
    branding: storeBrandingUpdateSchema,
    social: storeSocialUpdateSchema,
    seo: storeSeoUpdateSchema,
    delivery: storeDeliveryUpdateSchema,
    payments: storePaymentsUpdateSchema,
    // nullable, not a union: a union would report a bad account number as "payout" instead of "payout.accountNumber".
    payout: payoutDetailsSchema.nullable(),
    theme: storeThemeUpdateSchema,
    messages: storeMessagesUpdateSchema,
    // Sprint 5 EP-11: phone confirmation mode and the risk rules.
    fraud: storeFraudUpdateSchema,
    // Sprint 5 EP-13: the return window.
    returns: storeReturnsUpdateSchema,
    // Sprint 7 (S7-B6): redirect the platform address to the verified custom domain.
    domain: storeDomainUpdateSchema,
    // Sprint 7 (S7-B7): the Stiletto theme config. null resets it to the defaults. Strict (theme-config.ts).
    themeConfig: storeThemeConfigUpdateSchema.nullable(),
    // Sprint 8 (S8-B1, D-118): the store's tax (off by default, one rate, exclusive or inclusive). Owner and manager may change it. Strict (tax.ts).
    tax: storeTaxUpdateSchema,
    // S11-B9a (D-130): tagline, favicon, About, opening hours and footer note. Owner and manager. Strict.
    content: storeContentUpdateSchema,
    // Sprint 10 (EP-34.US02.T03, D-124): the cashier settings (discount limit, receipt texts). Owner and manager. Strict (pos.ts).
    pos: storePosUpdateSchema,
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, { message: 'change at least one setting' });
export type StoreSettingsUpdate = z.output<typeof storeSettingsUpdateSchema>;

// --------------------------------------------------------------------------------------------- what the screen reads

/** Only the last 4 characters of an account number ever leave the server. */
export function maskAccountNumber(value: string): string {
  const clean = value.replace(/\s/g, '');
  return clean.length <= 4 ? '••••' : '••••' + clean.slice(-4);
}

const mediaSchema = z.object({ id: z.string(), url: z.string().nullable() }).nullable();

/** The theme config as the editor reads it (S7-B7). */
export const storeThemeConfigReadSchema = z.object({
  primaryColor: z.string(),
  accentColor: z.string(),
  fontFamily: z.string(),
  heroTitle: z.string().nullable(),
  heroSubtitle: z.string().nullable(),
  heroImage: mediaSchema,
  heroCtaLabel: z.string().nullable(),
  heroCtaLink: z.string().nullable(),
  announcementText: z.string().nullable(),
  announcementEnabled: z.boolean(),
  showFeatured: z.boolean(),
  showCategories: z.boolean(),
  showReviews: z.boolean(),
  showBlog: z.boolean(),
  // S11-B3 (FIX NOW B): the appearance; an older backend sends neither (the editor then shows the defaults).
  colorMode: z.string().optional(),
  accentPreset: z.string().optional(),
  // S11-B9a: the phone hero picture and the About switch; an older backend sends neither.
  heroImageMobile: mediaSchema.optional(),
  showAbout: z.boolean().optional(),
});
export type StoreThemeConfigRead = z.output<typeof storeThemeConfigReadSchema>;

/** The content group as the settings screen reads it (S11-B9a): pictures as media (id and url). */
export const storeContentReadSchema = z.object({
  tagline: z.string().nullable(),
  favicon: mediaSchema,
  aboutTitle: z.string().nullable(),
  aboutText: z.string().nullable(),
  aboutImage: mediaSchema,
  openingHours: z.string().nullable(),
  footerNote: z.string().nullable(),
});
export type StoreContentRead = z.output<typeof storeContentReadSchema>;

export const maskedPayoutSchema = z.object({
  method: z.enum(PAYOUT_METHODS),
  accountTitle: z.string(),
  accountNumberMasked: z.string(),
  bankName: z.string().nullable(),
  updatedAt: z.string().nullable(),
});
export type MaskedPayout = z.output<typeof maskedPayoutSchema>;

export const storeSettingsSchema = z.object({
  id: z.string(),
  slug: z.string(),
  status: z.string(),
  profile: z.object({
    name: z.string(),
    description: z.string().nullable(),
    contactPhone: z.string().nullable(),
    whatsappNumber: z.string().nullable(),
    contactEmail: z.string().nullable(),
    address: z.string().nullable(),
    city: z.string().nullable(),
  }),
  branding: z.object({ logo: mediaSchema, banner: mediaSchema }),
  social: z.object({ facebook: z.string().nullable(), instagram: z.string().nullable(), tiktok: z.string().nullable(), whatsapp: z.string().nullable() }),
  seo: z.object({ title: z.string().nullable(), description: z.string().nullable(), image: mediaSchema }),
  delivery: z.object({
    defaultRate: z.number().int().min(0),
    freeOver: z.number().int().min(0).nullable(),
    cityRates: z.array(z.object({ city: z.string(), rate: z.number().int().min(0) })),
    estimate: z.string().nullable(),
  }),
  payments: z.object({
    codEnabled: z.boolean(),
    cardEnabled: z.boolean(),
    /** Card is only offered when the platform's Stripe keys are set too. */
    cardAvailable: z.boolean(),
  }),
  payout: maskedPayoutSchema.nullable(),
  theme: z.object({
    activeTheme: z.string(),
    supportsCardCheckout: z.boolean(),
    /** Sprint 7 (D-115): the theme the store chose earlier but that is not available (removed, coming soon or unknown). The store renders activeTheme instead; the Theme tab says so. */
    unavailableTheme: z.string().nullable().optional(),
  }),
  messages: z.object({ whatsappTemplate: z.string().nullable(), emailFooter: z.string().nullable(), abandonedCartEmail: z.boolean() }),
  fraud: storeFraudSchema,
  returns: storeReturnsSchema,
  /** Sprint 7 (S7-B6). Optional so an older backend still parses. */
  domain: storeDomainSettingsSchema.optional(),
  /** Sprint 7 (S7-B7): the theme config with the defaults filled in; the hero image is the media (id and url) or null. Optional so an older backend still parses. */
  themeConfig: storeThemeConfigReadSchema.optional(),
  /** Sprint 8 (S8-B1): the tax settings with the defaults filled in (off, 0%, exclusive, "Tax"). Optional so an older backend still parses. */
  tax: storeTaxReadSchema.optional(),
  /** S11-B9a. Optional so an older backend still parses. */
  content: storeContentReadSchema.optional(),
  /** Sprint 10 (D-124): the cashier settings. Optional so an older backend still parses. */
  pos: storePosSettingsSchema.optional(),
  updatedAt: z.string().nullable(),
});
export type StoreSettings = z.output<typeof storeSettingsSchema>;

// -------------------------------------------------------------------------------------------- readiness and go-live

/** The go-live checklist (D-094), in the order the dashboard shows it. tab names the settings tab that fixes it. */
/** Sprint 7 (S7-B6): 'domain' is listed only while a custom domain is connected, and is optional: it never blocks go-live and is never in `missing`. */
export const STORE_READINESS_ITEMS = ['profile', 'delivery', 'payment', 'payout', 'product', 'email', 'domain'] as const;
export type StoreReadinessItem = (typeof STORE_READINESS_ITEMS)[number];

/** Sprint 5 EP-11.US04.T03: a warning does not block go-live. Only 'stock' exists: every published product is out of stock. */
export const STORE_READINESS_WARNINGS = ['stock'] as const;
export type StoreReadinessWarningKey = (typeof STORE_READINESS_WARNINGS)[number];

export const storeReadinessSchema = z.object({
  ready: z.boolean(),
  status: z.string(),
  items: z.array(z.object({ key: z.enum(STORE_READINESS_ITEMS), ok: z.boolean(), label: z.string(), tab: z.string(), optional: z.boolean().optional() })),
  missing: z.array(z.enum(STORE_READINESS_ITEMS)),
  /** Absent when there is nothing to warn about. Never part of `missing`, never blocks go-live. */
  warnings: z.array(z.object({ key: z.enum(STORE_READINESS_WARNINGS), label: z.string(), tab: z.string() })).optional(),
});
export type StoreReadiness = z.output<typeof storeReadinessSchema>;

export const storeGoLiveResponseSchema = z.object({
  status: z.enum(['active', 'pending']),
  /** True when the platform requires an admin to approve: the store stays pending until then. */
  waitingForApproval: z.boolean(),
  message: z.string(),
});
export type StoreGoLiveResponse = z.output<typeof storeGoLiveResponseSchema>;

export const themeListResponseSchema = z.object({
  themes: z.array(z.object({ slug: z.string(), name: z.string(), tier: z.string(), previewImage: z.string().nullable(), isDefaultForNewStores: z.boolean(), supportsCardCheckout: z.boolean() })),
});

// ------------------------------------------------------------------------------------------------- delivery quote

export interface DeliveryQuoteInput {
  defaultRate: number;
  /** Free when the items after discount reach this. null or 0: no offer. */
  freeOver: number | null;
  /** The store's rate per city, keyed by cityKey(). */
  cityRates?: Readonly<Record<string, number>>;
  /** The shipping city; unlisted or missing pays the default rate. */
  city?: string | null;
  itemsAfterDiscount: number;
  /** Each line's own charge, or null to use the store's rate. Default: one line without its own charge. */
  lineCharges?: ReadonlyArray<number | null>;
}

export interface DeliveryQuote {
  /** The store's rate for this city (the override when set, else the default). */
  rate: number;
  free: boolean;
  /** Whole rupees: 0 when free, else the highest line charge (an order ships as one parcel). */
  charge: number;
}

/** The store's rate for a city: its override when there is one, else the default rate. */
export function deliveryRateFor(defaultRate: number, cityRates: Readonly<Record<string, number>> | undefined, city: string | null | undefined): number {
  if (city && cityRates) {
    const override = cityRates[cityKey(city)];
    if (typeof override === 'number' && Number.isFinite(override) && override >= 0) return override;
  }
  return defaultRate;
}

/**
 * The ONE delivery rule (D-094): the server prices carts and orders with it and the settings screen previews with it, so the
 * preview can never disagree with checkout.
 */
export function quoteDelivery(input: DeliveryQuoteInput): DeliveryQuote {
  const rate = deliveryRateFor(input.defaultRate, input.cityRates, input.city);
  const threshold = input.freeOver;
  const free = threshold !== null && threshold > 0 && input.itemsAfterDiscount >= threshold;
  let charge = 0;
  if (!free) {
    for (const own of input.lineCharges ?? [null]) {
      const line = own ?? rate;
      if (line > charge) charge = line;
    }
  }
  return { rate, free, charge: Math.max(0, Math.round(charge)) };
}

/** The city rows of the settings screen as the map quoteDelivery reads. */
export function cityRateMap(rows: ReadonlyArray<{ city: string; rate: number }>): Record<string, number> {
  const map: Record<string, number> = {};
  for (const row of rows) map[cityKey(row.city)] = row.rate;
  return map;
}

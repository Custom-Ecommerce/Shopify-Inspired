import { z } from "zod";
import { THEME_ACCENT_PRESETS, THEME_COLOR_MODES } from "@markaz/contracts/theme-config";

/**
 * Zod schemas for the seller storefront API (`/api/storefront/v1`, report §4.4).
 *
 * These mirror the backend DTO projections field for field. Parsing is strict
 * about shape and types (a missing or mistyped field fails the whole response)
 * but tolerant of EXTRA keys, which are stripped. That lets the seller add a
 * field without taking the storefront down during a staggered deploy.
 *
 * Pure module with no I/O: types derived from here may be imported anywhere.
 */

/* ------------------------------ primitives ------------------------------ */

/** Cloudinary URLs are absolute, but Payload-local media can be relative. */
const mediaUrl = z.string().min(1);
const nullableText = z.string().nullable();
/** Shoppers only ever see whole rupees (D-004). */
const price = z.number().int().nonnegative();

export const StoreStatus = z.enum(["active", "pending", "suspended", "archived"]);
export type StoreStatus = z.infer<typeof StoreStatus>;

export const StorefrontImage = z.object({
  url: mediaUrl,
  alt: z.string(),
});
export type StorefrontImage = z.infer<typeof StorefrontImage>;

/* -------------------------------- store --------------------------------- */

export const StorefrontStore = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  internalHandle: z.string().nullable(),
  name: z.string(),
  status: StoreStatus,
  isThemeDemo: z.boolean(),
  branding: z.object({
    logoUrl: z.string().nullable(),
    bannerUrl: z.string().nullable().optional(),
    announcementText: nullableText,
    heroBanners: z.array(
      z.object({
        imageUrl: z.string().nullable(),
        heading: nullableText,
        subheading: nullableText,
        linkUrl: nullableText,
      }),
    ),
  }),
  seo: z.object({
    title: nullableText,
    description: nullableText,
    imageUrl: z.string().nullable(),
  }),
  commerce: z.object({
    currency: z.literal("PKR"),
    codEnabled: z.boolean(),
    cardEnabled: z.boolean(),
    deliveryRate: price,
    freeDeliveryThreshold: price.nullable(),
    whatsappNumber: nullableText,
    deliveryEstimate: nullableText.optional(),
    /** S11-B9a: the return window the seller saved (days above 0); absent when they saved none. */
    returnWindowDays: z.number().int().min(1).max(30).optional(),
  }),
  profile: z
    .object({
      description: nullableText,
      contactPhone: nullableText,
      contactEmail: nullableText,
      address: nullableText,
      city: nullableText,
    })
    .optional(),
  social: z.object({ facebook: nullableText, instagram: nullableText, tiktok: nullableText, whatsapp: nullableText }).optional(),
  /** S7-B6: the VERIFIED custom domain (a host), else null; and the "redirect the platform address to it" setting. */
  customDomain: z.string().nullable().optional(),
  redirectToCustomDomain: z.boolean().optional(),
  /** S7-B7: the validated Stiletto theme config, defaults filled in by the backend. Absent from an older backend: the theme then uses its defaults. */
  themeConfig: z
    .object({
      primaryColor: z.string().regex(/^#[0-9a-f]{6}$/),
      accentColor: z.string().regex(/^#[0-9a-f]{6}$/),
      fontFamily: z.enum(["theme", "system", "serif", "rounded", "mono"]),
      heroTitle: z.string().max(80).nullable(),
      heroSubtitle: z.string().max(160).nullable(),
      heroImageUrl: z.string().nullable(),
      heroCtaLabel: z.string().max(30).nullable(),
      // An internal path or an https address only; the theme validates it again.
      heroCtaLink: z.string().max(300).regex(/^(\/(?!\/)|https:\/\/[^/])/).nullable(),
      announcementText: z.string().max(120).nullable(),
      announcementEnabled: z.boolean(),
      showFeatured: z.boolean(),
      showCategories: z.boolean(),
      showReviews: z.boolean(),
      showBlog: z.boolean(),
      // S11-B3 (FIX NOW B): the appearance. An older backend sends neither: light and the theme's own accent.
      colorMode: z.enum(THEME_COLOR_MODES).default("light"),
      accentPreset: z.enum(THEME_ACCENT_PRESETS).default("default"),
      // S11-B9a: an older backend sends neither: no phone picture and the About section on.
      heroImageMobileUrl: z.string().nullable().default(null),
      showAbout: z.boolean().default(true),
    })
    .optional(),
  /** S11-B9a (D-130): the seller's theme-independent words and pictures. Absent when nothing is set. */
  content: z
    .object({
      tagline: nullableText,
      faviconUrl: z.string().nullable(),
      aboutTitle: nullableText,
      aboutText: nullableText,
      aboutImageUrl: z.string().nullable(),
      openingHours: nullableText,
      footerNote: nullableText,
    })
    .optional(),
  features: z.object({
    socialProofEnabled: z.boolean(),
  }),
  theme: z.object({
    activeTheme: nullableText,
  }),
});
export type StorefrontStore = z.infer<typeof StorefrontStore>;

/**
 * What the backend returns for a store that exists but is not active: its
 * state and nothing else. `active` is deliberately excluded, so a malformed
 * active-store DTO can never be mistaken for this shape.
 */
export const StorefrontStoreStatusOnly = z.object({
  status: z.enum(["pending", "suspended", "archived"]),
});
export type StorefrontStoreStatusOnly = z.infer<typeof StorefrontStoreStatusOnly>;

/* ------------------------------- category ------------------------------- */

export const StorefrontCategory = z.object({
  id: z.string().min(1),
  name: z.string(),
  slug: z.string().min(1),
  order: z.number(),
  description: nullableText,
  bannerUrl: z.string().nullable(),
});
export type StorefrontCategory = z.infer<typeof StorefrontCategory>;

/* ------------------------------- products ------------------------------- */

export const StockStatus = z.enum(["in_stock", "low_stock", "out_of_stock"]);
export type StockStatus = z.infer<typeof StockStatus>;

export const StorefrontProductSummary = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string(),
  currency: z.literal("PKR"),
  /** The from price: the cheapest variant's. */
  price,
  /** The compare-at of the cheapest variant, if it has one. */
  compareAtPrice: price.nullable(),
  /** Derived from the variants. */
  stockStatus: StockStatus,
  defaultVariantId: z.string().min(1),
  hasVariants: z.boolean(),
  primaryImage: StorefrontImage.nullable(),
  hoverImage: StorefrontImage.nullable().optional(),
  /** S11-B9a: the seller featured this product. Sent only when true. */
  featured: z.boolean().optional(),
  categories: z.array(
    z.object({
      id: z.string().min(1),
      slug: z.string().min(1),
      name: z.string(),
    }),
  ),
  avgRating: z.number().nonnegative(),
  reviewCount: z.number().int().nonnegative(),
});
export type StorefrontProductSummary = z.infer<typeof StorefrontProductSummary>;

export const StorefrontProductVariant = z.object({
  id: z.string().min(1),
  title: z.string(),
  price,
  compareAtPrice: price.nullable(),
  availability: StockStatus,
  optionValues: z.array(z.string()),
  imageId: z.string().nullable(),
});
export type StorefrontProductVariant = z.infer<typeof StorefrontProductVariant>;

export const StorefrontProductDetail = StorefrontProductSummary.extend({
  options: z.array(z.object({ name: z.string(), values: z.array(z.string()) })),
  variants: z.array(StorefrontProductVariant).min(1),
  /** Plain text, as the seller wrote it. */
  description: nullableText,
  /** HTML-escaped with newlines as `<br>`; the only markup it contains. */
  descriptionHtml: nullableText,
  highlights: z.array(z.string()),
  images: z.array(StorefrontImage),
  seo: z.object({
    title: nullableText,
    description: nullableText,
    imageUrl: z.string().nullable(),
  }),
  tags: z.array(z.string()),
  categorySlugs: z.array(z.string()),
  deliveryCharge: price,
});
export type StorefrontProductDetail = z.infer<typeof StorefrontProductDetail>;

/* ---------------------------- response envelopes ------------------------- */

/** `{ data }` success envelope. */
const envelope = <T extends z.ZodTypeAny>(data: T) => z.object({ data });

/** `{ error: { code, message }, ...extra }` failure envelope. Best-effort parse. */
export const StorefrontErrorEnvelope = z.object({
  error: z.object({
    code: z.string(),
    message: z.string().optional(),
  }),
  status: z.string().optional(),
});
export type StorefrontErrorEnvelope = z.infer<typeof StorefrontErrorEnvelope>;

export const StoreByKeyResponse = envelope(z.union([StorefrontStore, StorefrontStoreStatusOnly])).extend({
  /** True only when the backend accepted the preview credential for this exact store. */
  preview: z.boolean().optional(),
});
export const CategoriesResponse = envelope(z.array(StorefrontCategory));
export const ProductDetailResponse = envelope(StorefrontProductDetail);

export const ProductListResponse = z.object({
  data: z.array(StorefrontProductSummary),
  page: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  totalDocs: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});
export type ProductListResponse = z.infer<typeof ProductListResponse>;

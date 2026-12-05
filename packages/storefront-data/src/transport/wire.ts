import { z } from "zod";
import { storefrontCartQuoteLineSchema, storefrontCartQuoteResponseSchema, storefrontCartQuoteSchema } from "@markaz/contracts/checkout";

/*
 * Response shapes the remote transport and the browser BFF client accept. They mirror apps/storefront/lib/api/schemas.ts
 * and the storefront contracts in @markaz/contracts field for field. Zod strips keys it does not know, so a backend that
 * adds fields does not break existing storefronts. Move these into @markaz/contracts once Track B owns the contract.
 */

const price = z.number().int().nonnegative();
const nullableText = z.string().nullable();
const stockStatus = z.enum(["in_stock", "low_stock", "out_of_stock"]);

export const WireImage = z.object({
  url: z.string().min(1),
  alt: z.string(),
});

export const WireGalleryImage = WireImage.extend({
  id: z.string().min(1).optional(),
});

export const WireVideo = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  posterUrl: z.string().nullable(),
  duration: z.number().nonnegative().nullable(),
});

export const WireCategoryList = z.object({
  data: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string(),
      slug: z.string().min(1),
      order: z.number(),
      description: nullableText,
      bannerUrl: nullableText,
    }),
  ),
});

export const WireProductSummary = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string(),
  currency: z.literal("PKR"),
  price,
  compareAtPrice: price.nullable(),
  stockStatus,
  defaultVariantId: z.string().min(1),
  hasVariants: z.boolean(),
  primaryImage: WireImage.nullable(),
  hoverImage: WireImage.nullable().optional(),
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
  previewLabel: z.enum(["Draft", "Sample product", "Removed by admin"]).nullable().optional(),
});

export const WireProductOption = z.object({
  name: z.string(),
  values: z.array(z.string()),
});

export const WireProductVariant = z.object({
  id: z.string().min(1),
  title: z.string(),
  price,
  compareAtPrice: price.nullable(),
  availability: stockStatus,
  onlyLeft: z.number().int().positive().nullable().optional(),
  optionValues: z.array(z.string()),
  imageId: z.string().nullable(),
});

export const WireProductDetail = WireProductSummary.extend({
  options: z.array(WireProductOption),
  variants: z.array(WireProductVariant).min(1),
  description: nullableText,
  highlights: z.array(z.string()),
  images: z.array(WireGalleryImage),
  videos: z.array(WireVideo).default([]),
  seo: z.object({
    title: nullableText,
    description: nullableText,
    imageUrl: z.string().nullable(),
  }),
  tags: z.array(z.string()),
  categorySlugs: z.array(z.string()),
  deliveryCharge: price,
  descriptionHtml: nullableText.optional(),
});

export const WireProductList = z.object({
  data: z.array(WireProductSummary),
  page: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  totalDocs: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
});

export const WireProductDetailEnvelope = z.object({
  data: WireProductDetail,
});

/** A created order. The storefront needs only the id and the total here; zod strips the other fields. */
export const WireOrderCreated = z.object({
  data: z.object({
    orderId: z.string().min(1),
    total: z.number().nonnegative(),
    checkoutUrl: z.string().min(1).nullable().optional(),
    accessToken: z.string().min(1).nullable().optional(),
  }),
});

const orderStatus = z.enum(["pending", "confirmed", "processing", "dispatched", "delivered", "cancelled", "returned"]);
const paymentMethod = z.enum(["cod", "card"]);

export const WireOrderItem = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  title: z.string(),
  variantTitle: z.string(),
  unitPrice: price,
  qty: z.number().int().min(1),
  lineTotal: price,
});

/** An order on the lookup response. Mirrors storefrontOrderSchema in @markaz/contracts. */
export const WireOrder = z.object({
  orderId: z.string().min(1),
  status: orderStatus,
  paymentMethod,
  paymentStatus: z.enum(["unpaid", "collected", "paid"]).default("unpaid"),
  subtotal: price,
  deliveryCharges: price,
  discount: price.default(0),
  /** Sprint 8 (S8-B1): the order's own tax snapshot (0 and null on an order with no tax). Mirrors storefrontOrderCreatedSchema. */
  taxAmount: price.default(0),
  taxMode: z.enum(["exclusive", "inclusive"]).nullable().default(null),
  taxLabel: z.string().nullable().default(null),
  total: price,
  createdAt: z.string().min(1),
  customerName: z.string(),
  phone: z.string(),
  city: nullableText,
  address: z.string(),
  items: z.array(WireOrderItem),
  updatedAt: z.string().min(1),
});

export const WireOrderLookup = z.object({
  data: WireOrder,
});

const trackingDate = z.string().min(1).nullable();

/** Customer tracking (EP-02 OB-4). Mirrors storefrontOrderTrackingSchema in @markaz/contracts; unknown keys are dropped. */
export const WireOrderTracking = z.object({
  orderId: z.string().min(1),
  status: orderStatus,
  createdAt: z.string().min(1),
  dates: z.object({
    pending: trackingDate,
    confirmed: trackingDate,
    processing: trackingDate,
    dispatched: trackingDate,
    delivered: trackingDate,
    cancelled: trackingDate,
    returned: trackingDate,
  }),
  courier: z.string().nullable(),
  trackingNumber: z.string().nullable(),
  trackingUrl: z.string().nullable(),
});

export const WireOrderTrackingEnvelope = z.object({
  data: WireOrderTracking,
});

/** The priced cart is the shared contract itself, not a copy of it. */
export const WireCartQuoteLine = storefrontCartQuoteLineSchema;
export const WireCartQuote = storefrontCartQuoteSchema;
export const WireCartQuoteEnvelope = storefrontCartQuoteResponseSchema;

export const WireErrorEnvelope = z.object({
  error: z.object({
    code: z.string(),
    message: z.string().optional(),
  }),
});

/**
 * A refused request. The backend puts productId and retryAfterSeconds beside `error`, not inside it
 * (see StorefrontHttpError.extra in the seller backend), so they are read from the top level.
 */
export const WireRefusal = z.object({
  error: z.object({
    code: z.string(),
    message: z.string().optional(),
  }),
  productId: z.string().optional(),
  retryAfterSeconds: z.number().optional(),
  /** The input that was refused, for example customer.phone. */
  field: z.string().optional(),
  /** Why a discount code was refused. */
  reason: z.string().optional(),
});
/* @theme-integration-patch:wire */

/** Sprint 5 EP-13: the return eligibility and the return created. Mirror ReturnEligibility and ReturnCreated in @markaz/contracts. */
export const WireReturnEligibilityEnvelope = z.object({
  data: z.object({
    eligible: z.boolean(),
    reason: z.enum(["not_delivered", "window_closed", "returns_off", "card_order", "nothing_left"]).nullable(),
    windowDays: z.number().int().min(0),
    deliveredAt: z.string().nullable(),
    windowEndsAt: z.string().nullable(),
    lines: z.array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().min(1),
        productTitle: z.string(),
        variantTitle: z.string(),
        unitPrice: z.number().int().min(0),
        deliveredQuantity: z.number().int().min(0),
        returnableQuantity: z.number().int().min(0),
      }),
    ),
  }),
});

export const WireReturnCreatedEnvelope = z.object({
  data: z.object({ returnNumber: z.string().min(1), status: z.literal("requested") }),
});

/** Sprint 5 EP-21: the review eligibility, the review created and a product's reviews. Mirror ReviewEligibility, ReviewCreated and ProductReviewsResponse in @markaz/contracts. */
export const WireReviewEligibilityEnvelope = z.object({
  data: z.object({
    eligible: z.boolean(),
    reason: z.enum(["not_delivered", "nothing_to_review", "already_reviewed", "unknown_product"]).nullable(),
    items: z.array(z.object({ productId: z.string().min(1), productTitle: z.string() })),
  }),
});

export const WireReviewCreatedEnvelope = z.object({
  data: z.object({ id: z.string().min(1), status: z.literal("approved") }),
});

export const WireProductReviewsEnvelope = z.object({
  data: z.object({
    reviews: z.array(
      z.object({
        id: z.string().min(1),
        rating: z.number().int().min(1).max(5),
        title: z.string().nullable(),
        body: z.string(),
        displayName: z.string(),
        verified: z.boolean(),
        createdAt: z.string(),
        reply: z.object({ text: z.string(), at: z.string() }).nullable(),
      }),
    ),
    summary: z.object({ average: z.number().min(0).max(5), count: z.number().int().min(0) }),
  }),
  page: z.number().int().min(1),
  totalPages: z.number().int().min(0),
});

/** Sprint 5 EP-28: the answer of the abandoned cart save. */
export const WireAbandonedCartSavedEnvelope = z.object({ data: z.object({ saved: z.literal(true) }) });

/** Sprint 7 (S7-B4): the answer of the contact form. Only a stored message is answered like this. */
export const WireContactReceivedEnvelope = z.object({ data: z.object({ received: z.literal(true) }) });

import { ReturnRefusedError, ReviewRefusedError } from "./errors";
import type {
  CartQuote,
  CartQuoteInput,
  CartQuoteLine,
  OrderConfirmationInput,
  OrderLookupInput,
  StorefrontOrderTracking,
  StorefrontOrder,
  StorefrontCategory,
  StorefrontOrderItem,
  StorefrontProductDetail,
  StorefrontProductSummary,
  StorefrontProductVariant,
  StorefrontReturnCreated,
  StorefrontReturnEligibility,
  SaveAbandonedCartInput,
  StorefrontProductReviews,
  StorefrontReview,
  StorefrontReviewCreated,
  StorefrontReviewEligibility,
  SubmitReviewInput,
  StorefrontTransport,
  SubmitOrderPayload,
  SubmitOrderResult,
  SubmitReturnInput,
} from "./types";
import { OrderRejectedError, TransportUnavailableError } from "./errors";
import type { ProductListPage, ProductQuery } from "./types";
import type { StorefrontArticle, StorefrontArticleList, StorefrontPage, StorefrontPageLink, StorefrontPageLookup } from "./content-types";
import { discountRefusalMessage, normalizePhoneE164 } from "@markaz/contracts/checkout";
import { quoteDelivery } from "@markaz/contracts/store-settings";

// Hardcoded dummy catalogue. Includes edge cases (no image, discount, out of stock,
// low stock, no reviews, free delivery, very long title) so themes are exercised from day one.
const NO_SEO = { title: null, description: null, imageUrl: null };

/** A product with no options, written the short way: the Default variant is filled in by mockProduct. */
export type MockProductInput = Omit<StorefrontProductDetail, "defaultVariantId" | "hasVariants" | "options" | "variants">;

export function mockProduct(input: MockProductInput): StorefrontProductDetail {
  const variantId = input.id + "_default";
  return {
    ...input,
    defaultVariantId: variantId,
    hasVariants: false,
    options: [],
    variants: [
      {
        id: variantId,
        title: "Default",
        price: input.price,
        compareAtPrice: input.compareAtPrice,
        availability: input.stockStatus,
        optionValues: [],
        imageId: null,
      },
    ],
  };
}

const MOCK_PRODUCT_INPUTS: MockProductInput[] = [
  {
    id: "prod_tee_001",
    slug: "classic-cotton-tee",
    title: "Classic Cotton Tee",
    currency: "PKR",
    price: 1299,
    compareAtPrice: 1599,
    stockStatus: "in_stock",
    primaryImage: { url: "https://res.cloudinary.com/demo/image/upload/sample.jpg", alt: "Classic cotton tee" },
    categories: [{ id: "cat_apparel", slug: "apparel", name: "Apparel" }],
    avgRating: 4.6,
    reviewCount: 128,
    description: "A soft, breathable everyday tee in 100% combed cotton with a relaxed fit.",
    highlights: ["100% combed cotton", "Relaxed fit", "Machine washable"],
    images: [
      { url: "https://res.cloudinary.com/demo/image/upload/sample.jpg", alt: "Classic cotton tee, front" },
      { url: "https://res.cloudinary.com/demo/image/upload/sample.jpg", alt: "Classic cotton tee, back" },
    ],
    seo: NO_SEO,
    tags: ["tee", "cotton", "everyday"],
    categorySlugs: ["apparel"],
    deliveryCharge: 150,
  },
  {
    id: "prod_kurta_002",
    slug: "embroidered-lawn-kurta",
    title: "Embroidered Lawn Kurta",
    currency: "PKR",
    price: 3450,
    compareAtPrice: null,
    stockStatus: "low_stock",
    primaryImage: null,
    categories: [{ id: "cat_apparel", slug: "apparel", name: "Apparel" }],
    avgRating: 0,
    reviewCount: 0,
    description: "Lightweight lawn kurta with hand-finished thread embroidery at the neckline.",
    highlights: ["Pure lawn fabric", "Hand-finished embroidery", "Dry clean recommended"],
    images: [],
    seo: NO_SEO,
    tags: ["kurta", "lawn", "embroidered"],
    categorySlugs: ["apparel"],
    deliveryCharge: 250,
  },
  {
    id: "prod_earbuds_003",
    slug: "wireless-earbuds-pro",
    title: "Wireless Earbuds Pro",
    currency: "PKR",
    price: 4999,
    compareAtPrice: 6500,
    stockStatus: "in_stock",
    primaryImage: null,
    categories: [{ id: "cat_electronics", slug: "electronics", name: "Electronics" }],
    avgRating: 4.2,
    reviewCount: 57,
    description: "True wireless earbuds with active noise cancellation and a charging case.",
    highlights: ["Active noise cancellation", "Up to 24 hours total playback", "IPX4 water resistance"],
    images: [],
    seo: NO_SEO,
    tags: ["audio", "wireless"],
    categorySlugs: ["electronics"],
    deliveryCharge: 0,
  },
  {
    id: "prod_sheets_004",
    slug: "premium-bed-sheet-set",
    title: "Premium Bed Sheet Set",
    currency: "PKR",
    price: 2750,
    compareAtPrice: null,
    stockStatus: "out_of_stock",
    primaryImage: null,
    categories: [{ id: "cat_home", slug: "home", name: "Home" }],
    avgRating: 4.8,
    reviewCount: 14,
    description: "Fitted sheet, flat sheet and two pillowcases in soft percale cotton.",
    highlights: ["Percale weave", "Four-piece set", "Shrink resistant"],
    images: [],
    seo: NO_SEO,
    tags: ["bedding", "cotton"],
    categorySlugs: ["home"],
    deliveryCharge: 300,
  },
  {
    id: "prod_rice_005",
    slug: "organic-basmati-rice-5kg",
    title: "Organic Basmati Rice 5kg, Extra Long Aged Grain Pack for Families Who Buy in Bulk Every Month",
    currency: "PKR",
    price: 2100,
    compareAtPrice: null,
    stockStatus: "in_stock",
    primaryImage: null,
    categories: [{ id: "cat_grocery", slug: "grocery", name: "Grocery" }],
    avgRating: 3.9,
    reviewCount: 3,
    description: "Long-grain basmati, aged for flavour and aroma, packed in a resealable bag.",
    highlights: ["Aged long grain", "Resealable pack", "Product of Pakistan"],
    images: [],
    seo: NO_SEO,
    tags: ["rice", "grocery", "bulk"],
    categorySlugs: ["grocery"],
    deliveryCharge: 200,
  },
];

export const DEFAULT_MOCK_PRODUCTS: StorefrontProductDetail[] = MOCK_PRODUCT_INPUTS.map(mockProduct);

export interface MockFixtures {
  /** Sprint 5 EP-21: sample reviews by product slug, for a theme's demo. Without them every product shows the empty state. */
  reviews?: Record<string, StorefrontReview[]>;
  products: StorefrontProductDetail[];
  /** Sprint 7 (S7-B3): sample published articles and pages, for a theme's demo. Without them the demo has no blog and no pages. */
  articles?: StorefrontArticle[];
  pages?: StorefrontPage[];
  /**
   * S11-B6b: when given, the demo quote and order charge delivery as the seller backend does (the largest of the lines' own delivery charges; free from
   * `freeOver`), so a demo cart agrees with its product pages. Absent: no delivery is charged, as before.
   */
  delivery?: { freeOver: number | null };
  /**
   * S11-B7: sample orders the demo starts with, so a look-up can find them. A delivered one can be reviewed once per product, as on a live store. Only the
   * Theme Lab gives these; a theme's own demo has none, so its orders stay the ones placed in the visit.
   */
  orders?: StorefrontOrder[];
}

/**
 * A mock transport over a set of fixtures. Each instance has its own order book, so two themes' demos never see each
 * other's orders. The default instance below is the transport every demo used before this factory existed.
 */
export function createMockTransport(fixtures: MockFixtures): StorefrontTransport {
  const FIXTURES = fixtures.products;
  const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  // Fresh copies per call, so callers cannot mutate the fixtures.
  function clone<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
  }

  function toSummary(product: StorefrontProductDetail): StorefrontProductSummary {
    return {
      id: product.id,
      slug: product.slug,
      title: product.title,
      currency: product.currency,
      price: product.price,
      compareAtPrice: product.compareAtPrice,
      stockStatus: product.stockStatus,
      defaultVariantId: product.defaultVariantId,
      hasVariants: product.hasVariants,
      primaryImage: product.primaryImage,
      ...(product.images[1] ? { hoverImage: { url: product.images[1].url, alt: product.images[1].alt } } : {}),
      categories: product.categories,
      avgRating: product.avgRating,
      reviewCount: product.reviewCount,
      // S11-B9d1: as the live wire sends it, only when the seller featured the product.
      ...(product.featured === true ? { featured: true } : {}),
    };
  }

  async function getProducts(): Promise<StorefrontProductSummary[]> {
    await delay(150);
    return FIXTURES.map((product) => toSummary(clone(product)));
  }

  async function getProductsByIds(ids: string[]): Promise<StorefrontProductSummary[]> {
    await delay(150);
    return FIXTURES.filter((product) => ids.includes(product.id)).map((product) => toSummary(clone(product)));
  }

  async function getProduct(slug: string): Promise<StorefrontProductDetail | null> {
    await delay(150);
    const match = FIXTURES.find((product) => product.slug === slug);
    return match ? clone(match) : null;
  }

  // Orders accepted this session, keyed by idempotency key. A retry with the same key gets the first result back instead
  // of a second order. This is the duplicate-submit rule from the blueprint.
  const ORDER_DELAY_MS = 300;
  const orderBook = new Map<string, SubmitOrderResult>();
  // The same orders keyed by order id, so lookupOrder can find them.
  const orderById = new Map<string, StorefrontOrder>((fixtures.orders ?? []).map((order) => [order.orderId, order]));
  // "order id/product id" of every review written in this visit: one per product per order.
  const reviewed = new Set<string>();
  let orderSequence = 1000;

  const roundMoney = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

  /** The delivery charge of these products' lines, by the SAME rule the seller backend uses (quoteDelivery). 0 when the fixtures do not ask for it. */
  function deliveryFor(productIds: readonly string[], subtotal: number): number {
    if (!fixtures.delivery || productIds.length === 0) return 0;
    const lineCharges = productIds.map((id) => FIXTURES.find((item) => item.id === id)?.deliveryCharge ?? null);
    return quoteDelivery({ defaultRate: 0, freeOver: fixtures.delivery.freeOver, itemsAfterDiscount: subtotal, lineCharges }).charge;
  }

  /** The variant a line means, as the seller backend resolves it. Null when the id does not belong to the product. */
  function variantOf(product: StorefrontProductDetail, variantId: string | undefined): StorefrontProductVariant | null {
    if (variantId !== undefined) return product.variants.find((variant) => variant.id === variantId) ?? null;
    if (product.variants.length === 1) return product.variants[0];
    throw new OrderRejectedError({ code: "variant_required", productId: product.id });
  }

  /**
   * Mock of POST /cart/quote. Prices come from the fixtures. The fixtures carry availability but no counts, so the mock
   * never reports insufficient_stock. Delivery is charged only when the fixtures say so (MockFixtures.delivery). A demo has no discount codes.
   */
  async function quoteCart(input: CartQuoteInput): Promise<CartQuote> {
    await delay(120);
    const lines: CartQuoteLine[] = input.lines.map((line): CartQuoteLine => {
      const product = FIXTURES.find((item) => item.id === line.productId);
      if (!product) {
        return {
          productId: line.productId,
          variantId: line.variantId ?? null,
          title: null,
          variantTitle: null,
          unitPrice: null,
          qty: line.qty,
          lineTotal: null,
          issue: "unknown_product",
          availableQty: null,
        };
      }
      // A product with several variants and no choice is a line issue here, as on the backend. Only an order is refused.
      const variant = line.variantId === undefined && product.variants.length !== 1 ? null : variantOf(product, line.variantId);
      if (!variant) {
        return {
          productId: product.id,
          variantId: line.variantId ?? null,
          title: product.title,
          variantTitle: null,
          unitPrice: null,
          qty: line.qty,
          lineTotal: null,
          issue: "unknown_variant",
          availableQty: null,
        };
      }
      const base = { productId: product.id, variantId: variant.id, title: product.title, variantTitle: variant.title };
      if (variant.availability === "out_of_stock") {
        return { ...base, unitPrice: variant.price, qty: line.qty, lineTotal: null, issue: "out_of_stock", availableQty: 0 };
      }
      return {
        ...base,
        unitPrice: variant.price,
        qty: line.qty,
        lineTotal: roundMoney(variant.price * line.qty),
        issue: null,
        availableQty: null,
      };
    });
    const subtotal = roundMoney(lines.reduce((sum, line) => sum + (line.lineTotal ?? 0), 0));
    const deliveryCharges = deliveryFor(lines.filter((line) => line.issue === null).map((line) => line.productId), subtotal);
    return {
      lines,
      subtotal,
      deliveryCharges,
      discount: 0,
      taxAmount: 0,
      total: roundMoney(subtotal + deliveryCharges),
      canCheckout: lines.length > 0 && lines.every((line) => line.issue === null),
      discountCode: null,
      discountError: input.discountCode ? { reason: "unknown", message: discountRefusalMessage("unknown") } : null,
    };
  }

  /** Mock of POST /orders. Prices come from the fixtures here, never from the client. */
  async function submitOrder(payload: SubmitOrderPayload): Promise<SubmitOrderResult> {
    await delay(ORDER_DELAY_MS);

    const replay = orderBook.get(payload.idempotencyKey);
    if (replay) return { ...replay };

    if (payload.lines.length === 0) throw new OrderRejectedError({ code: "empty_order" });
    if (payload.paymentMethod === "card") throw new OrderRejectedError({ code: "payment_method_unavailable" });
    if (payload.discountCode) throw new OrderRejectedError({ code: "discount_rejected", reason: "unknown", message: discountRefusalMessage("unknown") });

    const items: StorefrontOrderItem[] = [];
    for (const line of payload.lines) {
      if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 99) {
        throw new OrderRejectedError({ code: "invalid_quantity", productId: line.productId });
      }
      const product = FIXTURES.find((item) => item.id === line.productId);
      if (!product) throw new OrderRejectedError({ code: "unknown_product", productId: line.productId });
      const variant = variantOf(product, line.variantId);
      if (!variant) throw new OrderRejectedError({ code: "unknown_variant", productId: line.productId });
      if (variant.availability === "out_of_stock") {
        throw new OrderRejectedError({ code: "out_of_stock", productId: line.productId });
      }
      items.push({
        productId: product.id,
        variantId: variant.id,
        title: product.title,
        variantTitle: variant.title,
        unitPrice: variant.price,
        qty: line.qty,
        lineTotal: roundMoney(variant.price * line.qty),
      });
    }

    const subtotal = roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0));
    const deliveryCharges = deliveryFor(items.map((item) => item.productId), subtotal);
    const total = roundMoney(subtotal + deliveryCharges);
    orderSequence += 1;
    const orderId = "ORD-" + orderSequence;
    const now = new Date().toISOString();

    // Payment is always cash on delivery here.
    orderById.set(orderId, {
      orderId,
      status: "pending",
      paymentMethod: "cod",
      paymentStatus: "unpaid",
      subtotal,
      deliveryCharges,
      discount: 0,
      taxAmount: 0,
      taxMode: null,
      taxLabel: null,
      total,
      createdAt: now,
      updatedAt: now,
      customerName: payload.customer.customerName,
      phone: normalizePhoneE164(payload.customer.phone) ?? payload.customer.phone,
      city: payload.customer.city,
      address: payload.customer.address,
      items,
    });

    const result: SubmitOrderResult = { orderId, total, accessToken: "demo-" + orderId };
    orderBook.set(payload.idempotencyKey, result);
    return { ...result };
  }

  /** Mock of POST /orders/lookup. Matches the order id and the normalised phone, as the seller backend does. */
  async function lookupOrder(input: OrderLookupInput): Promise<StorefrontOrder | null> {
    await delay(150);
    const order = orderById.get(input.orderId.trim());
    if (!order) return null;
    const phone = normalizePhoneE164(input.phone);
    if (phone === null || phone !== order.phone) return null;
    return clone(order);
  }

  /** Mock of POST /orders/confirmation. The token is only a stand-in: the demo's orders never leave the page's memory. */
  async function confirmOrder(input: OrderConfirmationInput): Promise<StorefrontOrder | null> {
    await delay(150);
    const order = orderById.get(input.orderNumber.trim());
    return order && input.token === "demo-" + order.orderId ? clone(order) : null;
  }

  /** Mock of POST /orders/track. The same matching as lookupOrder; the demo's orders never leave pending. */
  async function trackOrder(input: OrderLookupInput): Promise<StorefrontOrderTracking | null> {
    const order = await lookupOrder(input);
    if (!order) return null;
    return {
      orderId: order.orderId,
      status: order.status,
      createdAt: order.createdAt,
      dates: {
        pending: order.status === "cancelled" ? null : order.createdAt,
        confirmed: null,
        processing: null,
        dispatched: null,
        delivered: null,
        cancelled: null,
        returned: null,
      },
      courier: null,
      trackingNumber: null,
      trackingUrl: null,
    };
  }


  /** Mock of the return eligibility: the demo's orders never leave pending, so nothing is returnable and the reason says so. */
  async function getReturnEligibility(input: OrderLookupInput): Promise<StorefrontReturnEligibility | null> {
    const order = await lookupOrder(input);
    if (!order) return null;
    return { eligible: false, reason: "not_delivered", windowDays: 7, deliveredAt: null, windowEndsAt: null, lines: [] };
  }

  /** Mock of POST returns: refused the way the backend refuses an order that was not delivered. */
  async function submitReturn(input: SubmitReturnInput): Promise<StorefrontReturnCreated | null> {
    const order = await lookupOrder({ orderId: input.orderId, phone: input.phone });
    if (!order) return null;
    throw new ReturnRefusedError("This order has not been delivered yet, so it cannot be returned.", "not_delivered");
  }

  /** Mock of the review eligibility: only a delivered order (a lab sample; an order placed in the visit never leaves pending) can be reviewed. */
  async function getReviewEligibility(input: OrderLookupInput): Promise<StorefrontReviewEligibility | null> {
    const order = await lookupOrder(input);
    if (!order) return null;
    if (order.status !== "delivered") return { eligible: false, reason: "not_delivered", items: [] };
    const items = order.items.filter((item) => !reviewed.has(order.orderId + "/" + item.productId)).map((item) => ({ productId: item.productId, productTitle: item.title }));
    return { eligible: items.length > 0, reason: null, items };
  }

  /** Mock of POST reviews: refused the way the backend refuses an order that was not delivered. */
  async function submitReview(input: SubmitReviewInput): Promise<StorefrontReviewCreated | null> {
    const order = await lookupOrder({ orderId: input.orderId, phone: input.phone });
    if (!order) return null;
    if (order.status !== "delivered") throw new ReviewRefusedError("You can review the items once this order has been delivered.", "not_delivered");
    reviewed.add(order.orderId + "/" + input.productId);
    return { id: "demo-review-" + reviewed.size, status: "approved" };
  }

  /** Mock of a product's reviews: the fixtures' samples for that slug (newest first, 10 a page), else none. */
  async function getProductReviews(slug: string, page = 1): Promise<StorefrontProductReviews> {
    const all = [...(fixtures.reviews?.[slug] ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const perPage = 10;
    const count = all.length;
    const average = count === 0 ? 0 : Math.round((all.reduce((sum, review) => sum + review.rating, 0) / count) * 10) / 10;
    return { reviews: all.slice((page - 1) * perPage, page * perPage), summary: { average, count }, page, totalPages: Math.ceil(count / perPage) };
  }

  /** Mock of the abandoned cart save: the demo keeps nothing. */
  async function saveAbandonedCart(input: SaveAbandonedCartInput): Promise<void> {
    void input;
  }

  /** Like the backend: only categories that hold a product, in a fixed order. */
  async function listCategories(): Promise<StorefrontCategory[]> {
    const seen = new Map<string, StorefrontCategory>();
    for (const product of FIXTURES) {
      for (const category of product.categories) {
        if (seen.has(category.id)) continue;
        seen.set(category.id, { ...category, order: seen.size, description: null, bannerUrl: null });
      }
    }
    return [...seen.values()];
  }

  async function listProducts(query: ProductQuery = {}): Promise<ProductListPage> {
    await delay(150);
    let items = FIXTURES.filter((p) => (query.category ? p.categories.some((c) => c.slug === query.category) : true));
    if (query.q) {
      const needle = query.q.toLowerCase();
      items = items.filter((p) => p.title.toLowerCase().includes(needle));
    }
    if (query.sort === "price_asc") items = [...items].sort((a, b) => a.price - b.price);
    if (query.sort === "price_desc") items = [...items].sort((a, b) => b.price - a.price);
    if (query.sort === "rating") items = [...items].sort((a, b) => b.avgRating - a.avgRating);
    const limit = Math.max(1, query.limit ?? 48);
    const totalPages = Math.max(1, Math.ceil(items.length / limit));
    const page = Math.min(Math.max(1, query.page ?? 1), totalPages);
    return { items: items.slice((page - 1) * limit, page * limit).map(toSummary), page, totalPages };
  }

  // Sprint 7 (S7-B3): the blog and the pages over the fixtures (published only: fixtures hold nothing else).
  async function listArticles(page = 1, limit = 12): Promise<StorefrontArticleList> {
    const all = fixtures.articles ?? [];
    const totalPages = Math.max(1, Math.ceil(all.length / limit));
    const current = Math.min(Math.max(1, page), totalPages);
    const items = all.slice((current - 1) * limit, current * limit).map((article) => {
      const { content: _content, seoTitle: _seoTitle, seoDescription: _seoDescription, ...summary } = article;
      void _content;
      void _seoTitle;
      void _seoDescription;
      return clone(summary);
    });
    return { items, page: current, totalPages, totalDocs: all.length };
  }

  async function getArticle(slug: string): Promise<StorefrontArticle | null> {
    const found = (fixtures.articles ?? []).find((article) => article.slug === slug);
    return found ? clone(found) : null;
  }

  async function listPages(): Promise<StorefrontPageLink[]> {
    return (fixtures.pages ?? []).map((page, index) => ({ slug: page.slug, title: page.title, showInFooter: true, sortOrder: index, updatedAt: page.updatedAt }));
  }

  async function getPage(slug: string): Promise<StorefrontPageLookup> {
    const found = (fixtures.pages ?? []).find((page) => page.slug === slug);
    return found ? { kind: "found", page: clone(found) } : { kind: "none" };
  }

  return {
    kind: "mock",
    getProducts,
    getProductsByIds,
    listCategories,
    listProducts,
    getProduct,
    quoteCart,
    submitOrder,
    lookupOrder,
    confirmOrder,
    trackOrder,
    getReturnEligibility,
    submitReturn,
    getReviewEligibility,
    submitReview,
    getProductReviews,
    saveAbandonedCart,
    // Sprint 7 (S7-B4): a demo store has nobody to read a message, so the demo keeps nothing and says nothing was sent.
    submitContact: async () => {
      throw new TransportUnavailableError("not_implemented", "A demo store does not take messages.");
    },
    listArticles,
    getArticle,
    listPages,
    getPage,
  };
}

const defaultTransport = createMockTransport({ products: DEFAULT_MOCK_PRODUCTS });
export const getProducts = defaultTransport.getProducts;
export const getProduct = defaultTransport.getProduct;
export const quoteCart = defaultTransport.quoteCart;
export const submitOrder = defaultTransport.submitOrder;
export const lookupOrder = defaultTransport.lookupOrder;
export const mockTransport: StorefrontTransport = defaultTransport;

/* @theme-integration-patch:mock */

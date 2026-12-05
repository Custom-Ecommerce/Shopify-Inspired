import { z } from 'zod';

/*
 * Sprint 10 (EP-34.US01, D-121): the two sales channels.
 *
 * A product is live on Online (the storefront, its sitemap and search, and /api/v1), on POS (the counter in the seller portal), or on both. There is ONE stock
 * pool: a variant's stockQuantity is shared by both channels, never split. A product saved before Sprint 10 has no value and reads as 'online', so old products
 * and old API clients keep working.
 *
 * An order has a channel too: 'online' (the storefront checkout) or 'pos' (the counter). An order saved before Sprint 10 has none and reads as 'online'. A POS order
 * carries one of the POS payment methods and writes no commission (D-121); reports still count it.
 */

export const PRODUCT_CHANNELS = ['online', 'pos', 'both'] as const;
export type ProductChannels = (typeof PRODUCT_CHANNELS)[number];
export const DEFAULT_PRODUCT_CHANNELS: ProductChannels = 'online';

export const productChannelsSchema = z.enum(PRODUCT_CHANNELS, { message: 'Choose Online, POS or both.' });

/** The seller's words for each value ("Live on"). */
export const PRODUCT_CHANNEL_LABELS: Readonly<Record<ProductChannels, string>> = {
  online: 'Online store',
  pos: 'POS (counter)',
  both: 'Online store and POS',
};

/** The stored value read safely: anything missing or unknown is 'online' (the value every product had before Sprint 10). */
export function productChannelsOf(value: unknown): ProductChannels {
  return value === 'pos' || value === 'both' ? value : 'online';
}

/** True when the product may be shown and sold online (storefront, sitemap, search, /api/v1, the online checkout). */
export function isSoldOnline(value: unknown): boolean {
  return productChannelsOf(value) !== 'pos';
}

/** True when the product may be sold at the POS counter. */
export function isSoldAtPos(value: unknown): boolean {
  const channels = productChannelsOf(value);
  return channels === 'pos' || channels === 'both';
}

/**
 * The database filters, so every query names the channel the same way. Online uses "not pos", which also matches a document with no value (an old product);
 * POS lists name their two values.
 */
export const ONLINE_CHANNEL_FILTER: Readonly<Record<string, unknown>> = Object.freeze({ channels: { $ne: 'pos' } });
export const POS_CHANNEL_FILTER: Readonly<Record<string, unknown>> = Object.freeze({ channels: { $in: ['pos', 'both'] } });

export const ORDER_CHANNELS = ['online', 'pos'] as const;
export type OrderChannel = (typeof ORDER_CHANNELS)[number];

/** An order's channel read safely: anything missing or unknown is 'online' (every order before Sprint 10). */
export function orderChannelOf(value: unknown): OrderChannel {
  return value === 'pos' ? 'pos' : 'online';
}

/** How a POS sale was paid. Online orders keep their own methods (cod, card). */
export const POS_PAYMENT_METHODS = ['cash', 'card', 'jazzcash', 'easypaisa', 'other'] as const;
export type PosPaymentMethod = (typeof POS_PAYMENT_METHODS)[number];
export const posPaymentMethodSchema = z.enum(POS_PAYMENT_METHODS, { message: 'Choose how the customer paid.' });

/** The payment methods an online (storefront) order may carry. */
export const ONLINE_PAYMENT_METHODS = ['cod', 'card'] as const;

/** Every value an order's paymentMethod may hold, both channels together. */
export const ALL_ORDER_PAYMENT_METHODS = ['cod', 'card', 'cash', 'jazzcash', 'easypaisa', 'other'] as const;
export type AnyOrderPaymentMethod = (typeof ALL_ORDER_PAYMENT_METHODS)[number];

export const ORDER_CHANNEL_PAYMENT_LABELS: Readonly<Record<AnyOrderPaymentMethod, string>> = {
  cod: 'Cash on delivery',
  card: 'Card',
  cash: 'Cash',
  jazzcash: 'JazzCash',
  easypaisa: 'EasyPaisa',
  other: 'Other',
};

/** True when this payment method may be stored on an order of this channel. A missing method is allowed (an order before a method existed). */
export function paymentMethodFitsChannel(channel: unknown, method: unknown): boolean {
  if (method === null || method === undefined) return true;
  const allowed: readonly string[] = orderChannelOf(channel) === 'pos' ? POS_PAYMENT_METHODS : ONLINE_PAYMENT_METHODS;
  return typeof method === 'string' && allowed.includes(method);
}

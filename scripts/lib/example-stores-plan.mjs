// Sprint 15 phase 5D: what scripts/seed-example-stores.mjs and scripts/cleanup-example-stores.mjs decide, as pure functions (no database, no env, no
// files), so apps/seller/backend/test/example-stores-seed.test.ts can check them. The plans are deterministic: the same catalogue gives the same orders,
// the same keys and the same dates (relative to "now") on every run, which is what makes the seed safe to run again.

import { COURIERS, CUSTOMERS, EXAMPLE_LABEL, REVIEWS, STORES, pictureFile, pictureKeysOf, trackingLink } from './example-stores-catalogue.mjs';

const DAY = 86_400_000;
const HOUR = 3_600_000;

// ------------------------------------------------------------------------------------------------------------------- the target guard

/** The database name of a Mongo URI. A regex, not new URL(): a replica-set URI lists several hosts, which URL() rejects. */
export function databaseNameOf(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(String(uri ?? '').trim());
  if (!match) return '';
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/** The host part of a Mongo URI (credentials removed), lower case. */
export function hostsOf(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/([^/]+)/.exec(String(uri ?? '').trim());
  if (!match) return '';
  return match[1].replace(/^.*@/, '').toLowerCase();
}

/**
 * Only a database whose name contains "throwaway", and never a hosted cluster: a mongodb+srv address or an Atlas host (*.mongodb.net) is refused even
 * with that name. There is no flag that overrides this.
 */
export function targetDecision(uri) {
  const text = String(uri ?? '').trim();
  if (text === '') return { ok: false, reason: 'no-database-address' };
  if (/^mongodb\+srv:/i.test(text) || /mongodb\.net/i.test(hostsOf(text))) return { ok: false, reason: 'hosted-cluster' };
  if (!databaseNameOf(text).toLowerCase().includes('throwaway')) return { ok: false, reason: 'not-a-throwaway-database' };
  return { ok: true, reason: 'throwaway' };
}

export const REFUSAL_MESSAGES = Object.freeze({
  'no-database-address': 'Refusing to run: SELLER_MONGODB_URI is empty. Nothing was written.',
  'hosted-cluster': 'Refusing to run: the database is a hosted cluster (mongodb+srv or mongodb.net). These scripts only ever touch a local throwaway database. Nothing was written.',
  'not-a-throwaway-database': 'Refusing to run: SELLER_MONGODB_URI must name a database whose name contains "throwaway". Nothing was written.',
});

// ------------------------------------------------------------------------------------------------------------------- arguments

/**
 * --dry-run            plan and print, write nothing
 * --media=local        (default) uploads are stored as files in --media-dir and served from --media-base (no Cloudinary account is used)
 * --media=cloudinary   uploads go to the Cloudinary account of the environment, in the folder example-stores/<store>
 * --images=<dir>       where the pictures are: <dir>/<store>/<key>.webp and logo.png
 * --manifest=<file>    where the manifest is written
 */
export function parseArgs(argv) {
  const out = { dryRun: false, media: 'local', images: null, manifest: null, mediaDir: null, mediaBase: 'https://localhost:4100', errors: [] };
  for (const arg of argv) {
    if (arg === '--dry-run') out.dryRun = true;
    else if (arg.startsWith('--media=')) out.media = arg.slice(8);
    else if (arg.startsWith('--images=')) out.images = arg.slice(9);
    else if (arg.startsWith('--manifest=')) out.manifest = arg.slice(11);
    else if (arg.startsWith('--media-dir=')) out.mediaDir = arg.slice(12);
    else if (arg.startsWith('--media-base=')) out.mediaBase = arg.slice(13).replace(/\/+$/, '');
    else out.errors.push('unknown argument ' + arg);
  }
  if (out.media !== 'local' && out.media !== 'cloudinary') out.errors.push('--media is local or cloudinary');
  if (out.images === null) out.errors.push('--images=<dir> is required');
  if (out.manifest === null) out.errors.push('--manifest=<file> is required');
  if (out.media === 'local' && out.mediaDir === null) out.errors.push('--media-dir=<dir> is required with --media=local');
  if (out.media === 'local' && !/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(out.mediaBase)) out.errors.push('--media-base must be an http(s) origin');
  return out;
}

// ------------------------------------------------------------------------------------------------------------------- pictures

/** Width and height of a JPEG, PNG or WebP from its bytes; null when the format is not one of these. */
export function imageSize(bytes) {
  const buf = bytes;
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { type: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length > 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return { type: 'webp', width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    if (chunk === 'VP8 ') return { type: 'webp', width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (chunk === 'VP8L') {
      const bits = buf.readUInt32LE(21);
      return { type: 'webp', width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = buf[i + 1];
      const length = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { type: 'jpeg', width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      }
      i += 2 + length;
    }
  }
  return null;
}

/** The pictures a store needs, with the file each one is read from. */
export function picturePlan(store) {
  return pictureKeysOf(store).map((key) => ({ key, file: store.key + '/' + pictureFile(key), mime: key === 'logo' ? 'image/png' : 'image/webp' }));
}

/** The smallest long side a product or page photo may have (the brief: at least 1200 px). */
export const MIN_LONG_SIDE = 1200;

/** Problems with one picture's measured size: a photo needs MIN_LONG_SIDE on its long side, the logo (also the favicon) must be square, at least 180. */
export function pictureProblems(key, size) {
  if (size === null) return [key + ': not a PNG, JPEG or WebP file'];
  if (key === 'logo') return size.width === size.height && size.width >= 180 && size.type === 'png' ? [] : [key + ': the logo must be a square PNG of at least 180 px'];
  return Math.max(size.width, size.height) >= MIN_LONG_SIDE ? [] : [key + ': ' + size.width + 'x' + size.height + ' is below ' + MIN_LONG_SIDE + ' px on the long side'];
}

// ------------------------------------------------------------------------------------------------------------------- products

/** The variants of a catalogue product, in the order the create request sends them. */
export function variantsOf(product) {
  if (product.variants) return product.variants;
  return [{ values: [], price: product.price, sku: product.sku, stock: product.stock, compareAtPrice: product.compareAtPrice }];
}

/**
 * The body of POST /api/products for one catalogue product. Media ids come from the uploads (key -> id); categories from the created categories.
 */
export function productRequest(product, { categoryId, mediaId }) {
  const body = {
    title: product.title,
    slug: product.slug,
    categories: [categoryId],
    description: product.description,
    highlights: product.highlights,
    tags: product.tags,
    media: product.images.map((key) => mediaId(key)),
    isFeatured: product.featured === true,
    channels: product.channels ?? 'online',
  };
  if (product.options) {
    body.options = product.options;
    body.variants = product.variants.map((variant) => ({
      sku: variant.sku,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice ?? null,
      stockQuantity: variant.stock,
      lowStockThreshold: product.lowStockThreshold ?? null,
      optionValues: variant.values,
      ...(variant.image ? { imageId: mediaId(variant.image) } : {}),
    }));
  } else {
    body.price = product.price;
    body.compareAtPrice = product.compareAtPrice ?? null;
    body.sku = product.sku;
    body.stockQuantity = product.stock;
    body.lowStockThreshold = product.lowStockThreshold ?? null;
  }
  return body;
}

/** The body of PATCH /api/stores/:id for one store: every group the example store sets, pictures by media id. */
export function settingsRequest(spec, mediaId) {
  return {
    profile: { name: spec.name, description: spec.tagline + ' ' + EXAMPLE_LABEL, ...spec.profile },
    delivery: spec.delivery,
    payments: { codEnabled: true, cardEnabled: false },
    payout: { method: 'jazzcash', accountTitle: 'Muhammad Bilal', accountNumber: spec.profile.contactPhone },
    theme: { activeTheme: spec.theme },
    themeConfig: {
      heroImage: mediaId(spec.hero.image),
      heroTitle: spec.hero.title,
      heroSubtitle: spec.hero.subtitle,
      heroCtaLabel: spec.hero.cta,
      heroCtaLink: spec.hero.link,
      announcementText: spec.announcement,
      announcementEnabled: true,
      showFeatured: true,
      showCategories: true,
      showReviews: true,
      showBlog: true,
      showAbout: true,
      accentPreset: spec.accentPreset,
    },
    content: {
      tagline: spec.tagline,
      favicon: mediaId('logo'),
      aboutTitle: spec.aboutTitle,
      aboutText: spec.aboutText,
      aboutImage: mediaId(spec.aboutImage),
      openingHours: spec.openingHours,
      footerNote: EXAMPLE_LABEL,
    },
    seo: { title: spec.name + ' | Example store', description: spec.tagline },
    fraud: spec.fraud,
    returns: { returnWindowDays: 7 },
    ...(spec.pos ? { pos: spec.pos } : {}),
  };
}

// ------------------------------------------------------------------------------------------------------------------- deterministic randomness

/** A small seeded generator (mulberry32): the same seed gives the same sequence on every run and every machine. */
export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------------------------------------------------------- orders

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled', 'returned'];
/** The orders span the last 45 days: day 0 is today, day 44 the oldest. */
export const SPAN_DAYS = 45;

/** The order's age in days for position i of n: more orders on recent days, like a store that is growing. */
export function daysAgoFor(i, n) {
  if (n <= 1) return 0;
  return Math.round((SPAN_DAYS - 1) * Math.pow(1 - i / (n - 1), 1.6));
}

/** The status an order of this age has reached today (before cancellations and returns are laid over it). */
export function statusForAge(daysAgo, roll) {
  if (daysAgo === 0) return 'pending';
  if (daysAgo === 1) return roll < 0.5 ? 'confirmed' : 'pending';
  if (daysAgo === 2) return roll < 0.5 ? 'processing' : 'confirmed';
  if (daysAgo === 3) return roll < 0.5 ? 'dispatched' : 'processing';
  if (daysAgo <= 6) return roll < 0.6 ? 'dispatched' : 'delivered';
  return 'delivered';
}

/** The stock key of a variant. */
const stockKey = (slug, variantIndex) => slug + '#' + variantIndex;

/** Shelf stock before any sale: product slug and variant index -> quantity. */
export function startingStock(store) {
  const stock = new Map();
  for (const product of store.products) variantsOf(product).forEach((variant, index) => stock.set(stockKey(product.slug, index), variant.stock));
  return stock;
}

function priceOf(store, slug, variantIndex) {
  const product = store.products.find((row) => row.slug === slug);
  return variantsOf(product)[variantIndex].price;
}

/** Picks a sellable variant (at least `keep` left after the sale), weighted: featured products three times as often. */
function pickLine(store, stock, rand, taken, { keep = 1, channels = null } = {}) {
  const candidates = [];
  for (const product of store.products) {
    if (taken.has(product.slug)) continue;
    if (channels !== null && !channels.includes(product.channels ?? 'online')) continue;
    variantsOf(product).forEach((variant, index) => {
      const left = stock.get(stockKey(product.slug, index)) ?? 0;
      if (left - 1 >= keep) candidates.push({ slug: product.slug, variantIndex: index, weight: product.featured ? 3 : 1, left });
    });
  }
  if (candidates.length === 0) return null;
  const total = candidates.reduce((sum, row) => sum + row.weight, 0);
  let roll = rand() * total;
  const chosen = candidates.find((row) => (roll -= row.weight) < 0) ?? candidates[candidates.length - 1];
  const qty = chosen.left - 2 >= keep && rand() < 0.15 ? 2 : 1;
  stock.set(stockKey(chosen.slug, chosen.variantIndex), chosen.left - qty);
  taken.add(chosen.slug);
  return { slug: chosen.slug, variantIndex: chosen.variantIndex, qty };
}

/** The regular customers (the first six) come back; Quetta (a flagged city) orders now and then. */
function pickCustomer(rand, i) {
  if (i % 13 === 7) return CUSTOMERS.findIndex((row) => row[1] === 'Quetta');
  if (rand() < 0.4) return Math.floor(rand() * 6);
  const others = CUSTOMERS.map((_, index) => index).filter((index) => index >= 6 && CUSTOMERS[index][1] !== 'Quetta');
  return others[Math.floor(rand() * others.length)];
}

/**
 * Counter sales of a store with POS (Bilal Time): three closed shifts on earlier days, four sales each. Paid by cash (the customer hands over a round
 * amount and gets change), card or JazzCash. Planned before the online orders, from the same shelf.
 */
export function planPos(store, stock = startingStock(store)) {
  if (!store.pos) return [];
  const rand = seeded(store.seed * 7 + 3);
  const shifts = [];
  for (const [number, daysAgo] of [10, 6, 2].entries()) {
    const sales = [];
    for (let s = 0; s < 4; s += 1) {
      const taken = new Set();
      const lines = [pickLine(store, stock, rand, taken, { keep: 2, channels: ['both', 'pos'] })];
      if (rand() < 0.3) lines.push(pickLine(store, stock, rand, taken, { keep: 2, channels: ['both', 'pos'] }));
      const clean = lines.filter(Boolean);
      const total = clean.reduce((sum, line) => sum + priceOf(store, line.slug, line.variantIndex) * line.qty, 0);
      const method = ['cash', 'card', 'cash', 'jazzcash'][s];
      const paid = method === 'cash' ? Math.ceil(total / 500) * 500 : total;
      sales.push({ key: 'example-' + store.key + '-pos-' + (number + 1) + '-' + (s + 1), minutes: 60 + s * 85, lines: clean, total, payments: [{ method, amount: paid }] });
    }
    const cash = sales.filter((sale) => sale.payments[0].method === 'cash').reduce((sum, sale) => sum + sale.total, 0);
    shifts.push({ number: number + 1, daysAgo, register: 'Counter 1', startingCash: 5000, openHour: 11, closeAfterMinutes: 9 * 60, sales, expectedCash: 5000 + cash });
  }
  return shifts;
}

/**
 * The online orders of one store, oldest first. Each has a stable idempotency key, its age, the customer, lines that the shelf can serve, the status it
 * should reach and what happens after delivery (a review, or a return request and how far it goes).
 */
export function planOrders(store, stock = startingStock(store)) {
  const rand = seeded(store.seed);
  const n = store.orderCount;
  const orders = [];
  for (let i = 0; i < n; i += 1) {
    const daysAgo = daysAgoFor(i, n);
    const customer = pickCustomer(rand, i);
    const taken = new Set();
    const lineCount = rand() < 0.72 ? 1 : rand() < 0.85 ? 2 : 3;
    const lines = [];
    for (let l = 0; l < lineCount; l += 1) {
      const line = pickLine(store, stock, rand, taken);
      if (line) lines.push(line);
    }
    if (lines.length === 0) throw new Error(store.key + ': the shelf ran out while planning order ' + (i + 1));
    const subtotal = lines.reduce((sum, line) => sum + priceOf(store, line.slug, line.variantIndex) * line.qty, 0);
    let status = statusForAge(daysAgo, rand());
    if (daysAgo >= 1 && i % 10 === 3) status = 'cancelled';
    const usable = store.discounts.find((row) => subtotal >= (row.minOrderAmount ?? 0));
    const discountCode = i % 11 === 6 && usable ? usable.code : null;
    const courier = COURIERS[i % COURIERS.length];
    const number = String(i + 1).padStart(2, '0');
    const trackingNumber = courier.replace(/[^A-Z]/gi, '').toUpperCase() + '-EX' + String(store.seed).padStart(2, '0') + number + String(4000 + i * 37);
    orders.push({
      index: i,
      key: 'example-' + store.key + '-order-' + number,
      daysAgo,
      minuteOfDay: 9 * 60 + Math.floor(rand() * 13 * 60),
      customer,
      lines,
      subtotal,
      discountCode,
      status,
      courier,
      trackingNumber,
      trackingUrl: trackingLink(courier, trackingNumber),
      after: null,
    });
  }
  // The newest orders that were not cancelled follow a fixed ladder, so every store shows each open status: 3 pending, 2 confirmed, 2 processing,
  // 3 dispatched. Older orders are delivered (an order needs about 62 hours to be delivered, so anything younger than 3 days stays dispatched).
  const open = orders.filter((order) => order.status !== 'cancelled').sort((a, b) => a.daysAgo - b.daysAgo || b.index - a.index);
  const ladder = ['pending', 'pending', 'pending', 'confirmed', 'confirmed', 'processing', 'processing', 'dispatched', 'dispatched', 'dispatched'];
  open.forEach((order, rank) => {
    order.status = rank < ladder.length ? ladder[rank] : order.daysAgo >= 3 ? 'delivered' : 'dispatched';
  });
  // Returns: two delivered orders come back in full (the order ends "returned"), one return is waiting, one approved, one rejected.
  const delivered = orders.filter((order) => order.status === 'delivered');
  const older = delivered.filter((order) => order.daysAgo >= 12 && order.daysAgo <= 38);
  const outcomes = ['refunded', 'rejected', 'refunded', 'approved', 'requested'];
  older.slice(0, outcomes.length).forEach((order, position) => {
    order.after = { kind: 'return', outcome: outcomes[position], reasonCode: ['damaged', 'changed_mind', 'wrong_item', 'changed_mind', 'other'][position] };
    if (outcomes[position] === 'refunded') order.status = 'returned';
  });
  // Reviews: every third delivered order without a return, cycling through the store's review texts.
  const texts = REVIEWS[store.key] ?? [];
  let next = 0;
  delivered
    .filter((order) => order.after === null)
    .forEach((order, position) => {
      if (position % 3 !== 0 || texts.length === 0) return;
      const [rating, title, body] = texts[next % texts.length];
      next += 1;
      order.after = { kind: 'review', rating, title, body };
    });
  return orders;
}

/** Both plans together, from one shelf: the counter first, then online. */
export function planStore(store) {
  const stock = startingStock(store);
  const pos = planPos(store, stock);
  const orders = planOrders(store, stock);
  return { pos, orders, endStock: stock };
}

/**
 * When each step of an order happens, in milliseconds from now (negative = in the past). Every time is before now. A step that would land in the future is
 * moved to just before now, keeping the order of the steps.
 */
export function orderTimes(order, now) {
  // minuteOfDay is Pakistan time (UTC+5).
  const placed = now - order.daysAgo * DAY - (now % DAY) + (order.minuteOfDay - 300) * 60_000;
  const placedAt = Math.min(placed, now - (60 - order.index) * 60_000 - 3 * HOUR);
  const cap = (at, slack) => Math.min(at, now - slack * 60_000);
  const t = {
    placed: placedAt,
    confirmed: cap(placedAt + 2 * HOUR, 50),
    processing: cap(placedAt + 7 * HOUR, 40),
    dispatched: cap(placedAt + 22 * HOUR, 30),
    delivered: cap(placedAt + 62 * HOUR, 20),
    cancelled: cap(placedAt + 3 * HOUR, 45),
  };
  t.collected = cap(t.delivered + 4 * HOUR, 15);
  t.afterDelivery = cap(t.delivered + 26 * HOUR, 10);
  t.returnApproved = cap(t.afterDelivery + 20 * HOUR, 8);
  t.returnReceived = cap(t.returnApproved + 70 * HOUR, 6);
  t.refunded = cap(t.returnReceived + 6 * HOUR, 4);
  return t;
}

// ------------------------------------------------------------------------------------------------------------------- analytics counters

/**
 * Visitor counters per UTC day that agree with the orders: every day has at least as many checkout starts as orders, more add-to-carts than checkout
 * starts, more product views than add-to-carts, more visits than product views. Counts only: nothing identifies a visitor.
 */
export function planCounters(store, orders, now) {
  const rand = seeded(store.seed * 31 + 1);
  const perDay = new Map();
  for (const order of orders) {
    const day = new Date(orderTimes(order, now).placed).toISOString().slice(0, 10);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }
  const slugs = store.products.flatMap((product) => Array(product.featured ? 3 : 1).fill(product.slug));
  const days = [];
  for (let d = SPAN_DAYS - 1; d >= 0; d -= 1) {
    const day = new Date(now - d * DAY).toISOString().slice(0, 10);
    const ordersOnDay = perDay.get(day) ?? 0;
    const checkoutStarts = ordersOnDay + Math.ceil(ordersOnDay * 0.5) + (rand() < 0.5 ? 1 : 0);
    const addToCart = checkoutStarts * 2 + Math.floor(rand() * 4) + 1;
    const productViews = addToCart * 2 + Math.floor(rand() * 6) + 2;
    const visits = Math.round(productViews * 1.4) + Math.floor(rand() * 8) + 3;
    const views = Array.from({ length: productViews }, () => slugs[Math.floor(rand() * slugs.length)]);
    days.push({ day, orders: ordersOnDay, visits, productViews, addToCart, checkoutStarts, views });
  }
  return days;
}

// ------------------------------------------------------------------------------------------------------------------- the manifest

/** The lists every store entry of the manifest must have, each with at least this many ids. */
export const MANIFEST_STORE_LISTS = Object.freeze({
  categories: 1,
  products: 8,
  media: 1,
  orders: 25,
  returns: 1,
  reviews: 1,
  discounts: 2,
  articles: 1,
  pages: 1,
  contactMessages: 1,
  tickets: 1,
});

const OBJECT_ID = /^[0-9a-f]{24}$/;

/** What is missing or wrong in a manifest: an empty list means it is complete. */
export function manifestProblems(manifest, { stores = STORES } = {}) {
  const problems = [];
  if (!manifest || typeof manifest !== 'object') return ['the manifest is not an object'];
  if (!String(manifest.database ?? '').toLowerCase().includes('throwaway')) problems.push('database: not a throwaway database');
  if (typeof manifest.password !== 'string' || manifest.password.length < 8) problems.push('password: missing');
  const accounts = Array.isArray(manifest.accounts) ? manifest.accounts : [];
  if (accounts.length === 0) problems.push('accounts: none');
  for (const account of accounts) {
    if (!OBJECT_ID.test(String(account.id))) problems.push('accounts: ' + account.email + ' has no id');
    if (!/@[a-z0-9.-]+\.test$/.test(String(account.email))) problems.push('accounts: ' + account.email + ' is not on a .test domain');
  }
  for (const store of stores) {
    const entry = manifest.stores?.[store.key];
    if (!entry) {
      problems.push(store.key + ': missing');
      continue;
    }
    if (!OBJECT_ID.test(String(entry.id))) problems.push(store.key + ': no store id');
    if (entry.slug !== store.slug) problems.push(store.key + ': slug is ' + entry.slug + ', expected ' + store.slug);
    if (entry.theme !== store.theme) problems.push(store.key + ': theme is ' + entry.theme + ', expected ' + store.theme);
    if (!accounts.some((account) => account.email === entry.ownerEmail)) problems.push(store.key + ': owner ' + entry.ownerEmail + ' is not in accounts');
    for (const [list, min] of Object.entries(MANIFEST_STORE_LISTS)) {
      const ids = entry[list];
      if (!Array.isArray(ids)) {
        problems.push(store.key + ': ' + list + ' missing');
        continue;
      }
      if (ids.length < min) problems.push(store.key + ': ' + list + ' has ' + ids.length + ', expected at least ' + min);
      if (ids.some((id) => !OBJECT_ID.test(String(id)))) problems.push(store.key + ': ' + list + ' has an id that is not an ObjectId');
      if (new Set(ids.map(String)).size !== ids.length) problems.push(store.key + ': ' + list + ' lists an id twice');
    }
    if (store.pos && (!Array.isArray(entry.posShifts) || entry.posShifts.length === 0)) problems.push(store.key + ': posShifts missing');
    if (store.pos && (!Array.isArray(entry.posSales) || entry.posSales.length === 0)) problems.push(store.key + ': posSales missing');
    if (entry.products?.length > 12) problems.push(store.key + ': more than 12 products');
    if (entry.orders?.length > 60) problems.push(store.key + ': more than 60 online orders');
    if (!Array.isArray(entry.cloudinaryPublicIds) || entry.cloudinaryPublicIds.length !== entry.media?.length) {
      problems.push(store.key + ': every media record needs its public id in cloudinaryPublicIds');
    }
  }
  return problems;
}

/** The dry-run summary of one store: what would be created. */
export function dryRunLines(store) {
  const { pos, orders, endStock } = planStore(store);
  const count = (status) => orders.filter((order) => order.status === status).length;
  const lowAfter = store.products.flatMap((product) => variantsOf(product).map((_, index) => ({ product, left: endStock.get(stockKey(product.slug, index)) }))).filter((row) => row.left > 0 && row.left <= (row.product.lowStockThreshold ?? 0)).length;
  return [
    store.name + ' (' + store.slug + ', theme ' + store.theme + '): ' + store.products.length + ' products, ' + store.categories.length + ' categories, ' + picturePlan(store).length + ' pictures',
    '  ' + orders.length + ' online orders over ' + SPAN_DAYS + ' days: ' + ORDER_STATUSES.map((status) => status + ' ' + count(status)).join(', '),
    '  returns ' + orders.filter((order) => order.after?.kind === 'return').length + ', reviews ' + orders.filter((order) => order.after?.kind === 'review').length + ', orders with a code ' + orders.filter((order) => order.discountCode).length + ', variants low on stock afterwards ' + lowAfter,
    '  POS: ' + (pos.length === 0 ? 'none' : pos.length + ' shifts, ' + pos.reduce((sum, shift) => sum + shift.sales.length, 0) + ' sales'),
  ];
}

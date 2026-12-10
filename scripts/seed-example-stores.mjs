// Sprint 15 phase 5D: four example stores of the invented seller "Muhammad Bilal" (Karachi), for screenshots and demonstrations.
//
// Writes ONLY to the database of SELLER_MONGODB_URI, and only when its name contains "throwaway" and it is not a hosted cluster (scripts/lib/example-stores-plan.mjs
// targetDecision; there is no override). Safe to run again: everything is found by a stable key (slug, code, idempotency key, alt text) and only what is
// missing is created; an order that is already further along is left alone. Run from the repo root:
//
//   pnpm --filter @markaz/seller-backend exec node --env-file="$PWD/verify/env.txt" --import tsx "$PWD/scripts/seed-example-stores.mjs" \
//     --images="<dir>" --manifest="<file>" [--media=local --media-dir="<dir>" --media-base=https://localhost:4100 | --media=cloudinary] [--dry-run]
//
// Everything goes through the seller backend's own code in this process (route handlers and lib functions, no server needed), the way
// verify/seed-app-demo.mjs does it. Past dates are made by moving this process's clock while an order is placed and moved on, so daily counters, history,
// stock movements and ledger rows agree with each other.
//
// --media=local (default) keeps the pictures off any image host: the Cloudinary upload that lib/cloudinary.ts makes is answered inside THIS process only
// (the file is written to --media-dir and its address is --media-base/<public id>), so no Cloudinary account is needed or touched. --media=cloudinary
// uploads to the account of the environment instead, into the folder example-stores/<store>; every public id is in the manifest either way.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

import { ACCOUNTS, ALT_TEXT, CUSTOMERS, EXAMPLE_PASSWORD, STORES, customerEmail, customerPhone } from './lib/example-stores-catalogue.mjs';
import {
  REFUSAL_MESSAGES,
  databaseNameOf,
  dryRunLines,
  imageSize,
  manifestProblems,
  orderTimes,
  parseArgs,
  pictureProblems,
  settingsRequest,
  picturePlan,
  planCounters,
  planStore,
  productRequest,
  targetDecision,
  variantsOf,
} from './lib/example-stores-plan.mjs';

// ------------------------------------------------------------------ guard and a closed environment, before any project module is loaded
const uri = (process.env.SELLER_MONGODB_URI ?? '').trim();
const decision = targetDecision(uri);
if (!decision.ok) {
  console.error(REFUSAL_MESSAGES[decision.reason]);
  process.exit(1);
}
const args = parseArgs(process.argv.slice(2));
if (args.errors.length > 0) {
  console.error('seed-example-stores: ' + args.errors.join('; '));
  process.exit(2);
}
const say = console.log.bind(console);

// Every picture is read and measured before anything is written: a missing or too small file stops the run here.
const pictures = new Map();
{
  const problems = [];
  for (const store of STORES) {
    for (const item of picturePlan(store)) {
      const path = join(resolve(args.images), item.file);
      if (!existsSync(path)) {
        problems.push(store.key + '/' + item.key + ': missing ' + path);
        continue;
      }
      const bytes = readFileSync(path);
      const size = imageSize(bytes);
      problems.push(...pictureProblems(item.key, size).map((line) => store.key + '/' + line));
      if (!ALT_TEXT[store.key]?.[item.key]) problems.push(store.key + '/' + item.key + ': no alt text');
      pictures.set(store.key + '/' + item.key, { bytes, mime: item.mime, name: item.file.split('/').pop(), alt: ALT_TEXT[store.key]?.[item.key] });
    }
  }
  if (problems.length > 0) {
    console.error('seed-example-stores: pictures are not ready:\n  ' + problems.join('\n  '));
    process.exit(3);
  }
}

if (args.dryRun) {
  say('DRY RUN against database "' + databaseNameOf(uri) + '": nothing is written.');
  for (const account of ACCOUNTS) say('account ' + account.email + ' (' + account.name + '), Growth plan');
  for (const store of STORES) say(dryRunLines(store).join('\n'));
  say('pictures checked: ' + pictures.size + ' (all present, measured, with alt text)');
  say('media: ' + (args.media === 'local' ? 'stored as files in ' + args.mediaDir + ', served from ' + args.mediaBase : 'uploaded to Cloudinary under example-stores/<store>'));
  process.exit(0);
}

delete process.env.MONGODB_URI;
// Nothing leaves this machine: no storefront or admin calls, no real mail, no push token of the platform.
for (const name of ['STOREFRONT_URL', 'ADMIN_BACKEND_URL', 'ADMIN_BACKEND_API_URL', 'RESEND_API_KEY', 'SMTP_HOST', 'SMTP_PASS', 'EXPO_PUSH_ACCESS_TOKEN']) delete process.env[name];
process.env.EMAIL_PROVIDER = 'log';
// Signing keys for this run only (the tokens never leave the process). A key already in the environment is used as it is.
for (const name of ['SELLER_AUTH_SECRET', 'ORDER_ACCESS_SECRET', 'PREVIEW_TOKEN_SECRET', 'CLIENT_ADDRESS_SIGNING_SECRET', 'UNSUBSCRIBE_SIGNING_SECRET']) {
  process.env[name] ||= randomBytes(32).toString('hex');
}

// ------------------------------------------------------------------ media: a local stand-in for the Cloudinary upload, in this process only
const LOCAL_CLOUD = 'example-stores-local';
if (args.media === 'local') {
  process.env.CLOUDINARY_CLOUD_NAME = LOCAL_CLOUD;
  process.env.CLOUDINARY_API_KEY = 'local';
  process.env.CLOUDINARY_API_SECRET = randomBytes(16).toString('hex');
  const mediaDir = resolve(args.mediaDir);
  const realFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const prefix = 'https://api.cloudinary.com/v1_1/' + LOCAL_CLOUD + '/';
    if (!url.startsWith(prefix)) return realFetch(input, init);
    const action = url.slice(prefix.length);
    const json = (body) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
    if (action === 'image/upload') {
      const form = init.body;
      const bytes = Buffer.from(await form.get('file').arrayBuffer());
      const size = imageSize(bytes);
      if (size === null) return new Response('{"error":{"message":"Invalid image file"}}', { status: 400 });
      const ext = size.type === 'jpeg' ? 'jpg' : size.type;
      const publicId = String(form.get('folder')) + '/' + createHash('sha256').update(bytes).digest('hex').slice(0, 20);
      const file = join(mediaDir, publicId + '.' + ext);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, bytes);
      return json({ secure_url: args.mediaBase + '/' + publicId + '.' + ext, public_id: publicId, resource_type: 'image', width: size.width, height: size.height, bytes: bytes.length, format: ext });
    }
    if (action.endsWith('/destroy')) return json({ result: 'ok' });
    return new Response('{"error":{"message":"not supported by the local stand-in"}}', { status: 400 });
  };
} else {
  for (const name of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) {
    if (!process.env[name]) {
      console.error('seed-example-stores: --media=cloudinary needs ' + name + ' in the environment. Nothing was written.');
      process.exit(2);
    }
  }
}

// The project's libraries log a line per notification; only this script's lines are wanted on screen.
console.log = console.info = console.warn = () => undefined;

const SRC = new URL('../apps/seller/backend/src/', import.meta.url);
const load = (path) => import(new URL(path, SRC).href);
const requireSeller = createRequire(new URL('../apps/seller/backend/package.json', import.meta.url));
const { NextRequest } = requireSeller('next/server');
// Mongoose calls a connection "disconnected" when Date.now() is far past its last heartbeat, and the libraries then skip alerts and daily counters
// without an error. With the clock moved by weeks that would happen by itself, so the heartbeat interval is longer than the span. lib/mongo.ts takes
// this connection over.
globalThis.__sellerMongo = { promise: requireSeller('mongoose').connect(uri, { bufferCommands: false, heartbeatFrequencyMS: 1_000_000_000 }) };
await globalThis.__sellerMongo.promise;

const services = await load('lib/services.ts');
const { connectSellerDb } = await load('lib/mongo.ts');
const { issueToken } = await load('lib/accounts.ts');
const { provisionStore } = await load('lib/workspace.ts');
const { ensureSellerMirror } = await load('lib/seller-mirror.ts');
const { requestUpgrade, claimPayment } = await load('lib/subscription-payments.ts');
const { confirmPayment } = await load('lib/subscription-payment-admin.ts');
const { transitionOrder } = await load('lib/order-transition.ts');
const { cancelOrder } = await load('lib/order-cancel.ts');
const { decideConfirmation } = await load('lib/order-confirmation.ts');
const { recordStorefrontEvent } = await load('lib/storefront-stats.ts');
const { refundCapFor } = await load('lib/returns.ts');
const routes = {
  store: await load('app/api/stores/[id]/route.ts'),
  goLive: await load('app/api/stores/[id]/go-live/route.ts'),
  branding: await load('app/api/stores/[id]/branding/[kind]/route.ts'),
  media: await load('app/api/media/route.ts'),
  mediaItem: await load('app/api/media/[id]/route.ts'),
  categories: await load('app/api/categories/route.ts'),
  category: await load('app/api/categories/[id]/route.ts'),
  products: await load('app/api/products/route.ts'),
  product: await load('app/api/products/[id]/route.ts'),
  publish: await load('app/api/products/[id]/publish/route.ts'),
  discounts: await load('app/api/discounts/route.ts'),
  articles: await load('app/api/storeArticles/route.ts'),
  pages: await load('app/api/storePages/route.ts'),
  tickets: await load('app/api/tickets/route.ts'),
  contactReply: await load('app/api/contactMessages/[id]/reply/route.ts'),
  checkout: await load('app/api/storefront/v1/stores/[id]/orders/route.ts'),
  contact: await load('app/api/storefront/v1/stores/[id]/contact/route.ts'),
  review: await load('app/api/storefront/v1/stores/[id]/orders/[number]/reviews/route.ts'),
  returnCreate: await load('app/api/storefront/v1/stores/[id]/orders/[number]/returns/route.ts'),
  returnApprove: await load('app/api/stores/[id]/returns/[returnId]/approve/route.ts'),
  returnReject: await load('app/api/stores/[id]/returns/[returnId]/reject/route.ts'),
  returnReceive: await load('app/api/stores/[id]/returns/[returnId]/receive/route.ts'),
  returnRefund: await load('app/api/stores/[id]/returns/[returnId]/refund/route.ts'),
  collect: await load('app/api/orders/[id]/payment/route.ts'),
  shifts: await load('app/api/stores/[id]/pos/shifts/route.ts'),
  shiftClose: await load('app/api/stores/[id]/pos/shifts/[shiftId]/close/route.ts'),
  sales: await load('app/api/stores/[id]/pos/sales/route.ts'),
};
const { planBootstrap, PLATFORM_SETTINGS_GLOBAL_TYPE } = await import(new URL('./lib/bootstrap-admin-plan.mjs', import.meta.url).href);
const { User, Store, Product, Category, Media, Order, Discount, Review, Return, StoreArticle, StorePage, ContactMessage, SupportTicket, Subscription, SubscriptionPayment, PosShift, DailyStat, SellerAlert, hashPassword } =
  services;

// ------------------------------------------------------------------ clock and calls
const RealDate = globalThis.Date;
let offset = 0;
const ShiftedDate = new Proxy(RealDate, {
  construct: (target, argList, newTarget) => Reflect.construct(target, argList.length ? argList : [target.now() + offset], newTarget),
  apply: (target) => new target(target.now() + offset).toString(),
  get: (target, prop, receiver) => (prop === 'now' ? () => target.now() + offset : Reflect.get(target, prop, receiver)),
});
const clockAt = (millis) => {
  offset = millis - RealDate.now();
  globalThis.Date = ShiftedDate;
};
const realClock = () => {
  offset = 0;
  globalThis.Date = RealDate;
};
const settle = (ms = 300) => new Promise((done) => setTimeout(done, ms));
const NOW = RealDate.now();
const DAY = 86_400_000;

const ctxOf = (user) => ({ userId: String(user._id), userObjectId: user._id, role: 'seller', actor: 'seller', tokenVersion: 0, storeRole: 'owner', emailVerified: true });
/** A token made inside the current (maybe moved) clock, so its times agree with it. */
const tokenOf = (user) => issueToken(String(user._id), 'seller');

/** Calls a route handler as the portal or storefront does, and fails loudly on anything but success (or an allowed status). */
async function call(handler, { method = 'POST', path, token, storeId, body, form, headers = {}, params, allow = [] }) {
  const request = new NextRequest('http://seller.local' + path, {
    method,
    headers: {
      ...(form ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: 'JWT ' + token } : {}),
      ...(storeId ? { 'x-store-id': storeId } : {}),
      ...headers,
    },
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const response = await handler(request, { params: Promise.resolve(params ?? {}) });
  const answer = await response.json().catch(() => null);
  if (response.status >= 300 && !allow.includes(response.status)) {
    throw new Error(`${method} ${path.replace(/[a-f0-9]{24}/g, ':id')} answered ${response.status} ${JSON.stringify(answer).slice(0, 400)}`);
  }
  return { status: response.status, answer };
}

const fileForm = (picture, alt) => {
  const form = new FormData();
  form.append('file', new Blob([picture.bytes], { type: picture.mime }), picture.name);
  if (alt !== undefined) form.append('alt', alt);
  return form;
};

// ------------------------------------------------------------------ platform, accounts, plan
async function platformDefaults(db) {
  const settingsDocs = await db.collection('globals').find({ globalType: PLATFORM_SETTINGS_GLOBAL_TYPE }).toArray();
  const planDocs = await db.collection('subscriptionPlans').find({}, { projection: { key: 1 } }).toArray();
  const plan = planBootstrap({ settingsDocs, planDocs, sellerUsers: [], stores: [], sellerMirrors: [] });
  const now = new Date();
  for (const row of plan.createPlans) await db.collection('subscriptionPlans').insertOne({ ...row, createdAt: now, updatedAt: now });
  if (plan.createSettings) await db.collection('globals').insertOne({ ...plan.createSettings, createdAt: now, updatedAt: now });
}

async function account({ name, email }) {
  const existing = await User.findOne({ email });
  if (existing) return existing;
  // The same fields and password hash as POST /api/signup, with the address already confirmed.
  return User.create({ name, email, role: 'seller', store: null, passwordHash: await hashPassword(EXAMPLE_PASSWORD), loginAttempts: 0, accountStatus: 'active', tokenVersion: 0, emailVerifiedAt: new Date(), lockUntil: null });
}

/** The seller asks for Growth, says they paid, an admin confirms. Growth allows three stores. */
async function growth(owner) {
  const sellerId = String(owner._id);
  const current = await Subscription.findOne({ seller: owner._id }).lean();
  if (current?.planKey === 'growth' && current.status === 'active') return;
  let payment = await SubscriptionPayment.findOne({ seller: owner._id, isOpen: true }).lean();
  if (!payment) {
    await requestUpgrade(sellerId, 'growth');
    payment = await SubscriptionPayment.findOne({ seller: owner._id, isOpen: true }).lean();
  }
  if (payment.status === 'requested') await claimPayment(sellerId, { paymentId: String(payment._id), method: 'jazzcash', reference: 'EXAMPLE-' + sellerId.slice(-6) });
  await confirmPayment({ paymentId: String(payment._id), amountRs: payment.amountRs, reason: 'Example stores for screenshots (throwaway database)' }, 'example-stores-seed');
}

// ------------------------------------------------------------------ one store
async function ensureStore(owner, spec) {
  let found = await Store.findOne({ slug: spec.slug });
  if (found && String(found.owner) !== String(owner._id)) throw new Error(spec.slug + ': the slug belongs to another account');
  if (!found) {
    const result = await provisionStore(ctxOf(owner), spec.createName);
    if (!result.ok) throw new Error(spec.slug + ': ' + JSON.stringify(result.body));
    found = await Store.findById(result.store.id);
    if (found.slug !== spec.slug) throw new Error(spec.slug + ': the store was created as ' + found.slug);
  }
  await ensureSellerMirror(owner._id);
  return String(found._id);
}

/** The sample product and category a new store starts with are removed through the delete routes, as a seller would. */
async function removeStarterItems(storeId, owner) {
  for (const row of await Product.find({ store: storeId, isDemo: true }).select('_id').lean()) {
    await call(routes.product.DELETE, { method: 'DELETE', path: `/api/products/${row._id}`, params: { id: String(row._id) }, token: await tokenOf(owner), storeId });
  }
  for (const row of await Category.find({ store: storeId, isDemo: true }).select('_id').lean()) {
    await call(routes.category.DELETE, { method: 'DELETE', path: `/api/categories/${row._id}`, params: { id: String(row._id) }, token: await tokenOf(owner), storeId });
  }
}

/** Uploads each picture once (found again by its alt text) and returns key -> media id. The logo goes through the branding route. */
async function ensureMedia(storeId, owner, spec) {
  const ids = new Map();
  process.env.CLOUDINARY_FOLDER = 'example-stores/' + spec.key;
  for (const item of picturePlan(spec)) {
    if (item.key === 'logo') continue;
    const picture = pictures.get(spec.key + '/' + item.key);
    let row = await Media.findOne({ store: storeId, alt: picture.alt }).select('_id').lean();
    if (!row) {
      const { answer } = await call(routes.media.POST, { path: '/api/media', token: await tokenOf(owner), storeId, form: fileForm(picture, picture.alt) });
      row = { _id: answer.id };
    }
    ids.set(item.key, String(row._id));
  }
  const storeDoc = await Store.findById(storeId).lean();
  let logoId = storeDoc?.storefront?.logo ? String(storeDoc.storefront.logo) : null;
  const picture = pictures.get(spec.key + '/logo');
  // A logo whose file changed since the last run (another size) is replaced through the same route; the record it replaced is removed after the
  // settings point the favicon at the new one (removeReplacedLogo).
  const current = logoId ? await Media.findById(logoId).select('filesize').lean() : null;
  if (current && current.filesize !== picture.bytes.length) {
    replacedLogos.set(storeId, logoId);
    logoId = null;
  }
  if (!logoId) {
    await call(routes.branding.POST, { path: `/api/stores/${storeId}/branding/logo`, params: { id: storeId, kind: 'logo' }, token: await tokenOf(owner), storeId, form: fileForm(picture) });
    const after = await Store.findById(storeId).lean();
    logoId = String(after.storefront.logo);
  }
  ids.set('logo', logoId);
  return ids;
}

const replacedLogos = new Map();

/** Deletes the logo record a new logo replaced, through the media route, once nothing uses it any more (the route refuses with 409 otherwise). */
async function removeReplacedLogo(storeId, owner) {
  const id = replacedLogos.get(storeId);
  if (!id || !(await Media.exists({ _id: id, store: storeId }))) return;
  await call(routes.mediaItem.DELETE, { method: 'DELETE', path: `/api/media/${id}`, params: { id }, token: await tokenOf(owner), storeId, allow: [409] });
}

async function ensureCatalogue(storeId, owner, spec, mediaId) {
  const categoryIds = new Map();
  for (const category of spec.categories) {
    let row = await Category.findOne({ store: storeId, slug: category.slug }).select('_id').lean();
    if (!row) {
      const body = { name: category.name, slug: category.slug, description: category.description, banner: mediaId(category.banner) };
      await call(routes.categories.POST, { path: '/api/categories', token: await tokenOf(owner), storeId, body });
      row = await Category.findOne({ store: storeId, slug: category.slug }).select('_id').lean();
    }
    categoryIds.set(category.slug, String(row._id));
  }
  for (const product of spec.products) {
    let row = await Product.findOne({ store: storeId, slug: product.slug }).select('_id isPublished').lean();
    if (!row) {
      const body = productRequest(product, { categoryId: categoryIds.get(product.category), mediaId });
      await call(routes.products.POST, { path: '/api/products', token: await tokenOf(owner), storeId, body });
      row = await Product.findOne({ store: storeId, slug: product.slug }).select('_id isPublished').lean();
    }
    if (!row.isPublished) await call(routes.publish.POST, { path: `/api/products/${row._id}/publish`, params: { id: String(row._id) }, token: await tokenOf(owner), storeId });
  }
  for (const discount of spec.discounts) {
    if (await Discount.exists({ store: storeId, code: discount.code })) continue;
    await call(routes.discounts.POST, { path: '/api/discounts', token: await tokenOf(owner), storeId, body: { ...discount, isActive: true } });
  }
}

// ------------------------------------------------------------------ orders
const CHAIN = ['pending', 'confirmed', 'processing', 'dispatched', 'delivered'];

async function placeOrder(storeId, spec, order, bySlug, times) {
  let row = await Order.findOne({ store: storeId, idempotencyKey: order.key }).lean();
  if (row) return row;
  const [name, city, address] = CUSTOMERS[order.customer];
  clockAt(times.placed);
  await call(routes.checkout.POST, {
    path: `/api/storefront/v1/stores/${storeId}/orders`,
    params: { id: storeId },
    headers: { 'idempotency-key': order.key },
    body: {
      customer: { customerName: name, phone: customerPhone(order.customer), address, city, email: customerEmail(order.customer) },
      lines: order.lines.map((line) => {
        const product = bySlug.get(line.slug);
        return { productId: String(product._id), variantId: String(product.variants[line.variantIndex]._id), qty: line.qty };
      }),
      paymentMethod: 'cod',
      ...(order.discountCode ? { discountCode: order.discountCode } : {}),
    },
  });
  await settle();
  realClock();
  return Order.findOne({ store: storeId, idempotencyKey: order.key }).lean();
}

async function progressOrder(storeId, owner, order, row, times) {
  const id = String(row._id);
  const actor = { userObjectId: owner._id, auditActor: 'seller:' + String(owner._id) };
  if (order.status === 'cancelled') {
    if (row.status !== 'cancelled') {
      clockAt(times.cancelled);
      const result = await cancelOrder({ orderId: id, storeId, reason: 'Customer asked to cancel on the phone', actor });
      if (result.outcome !== 'cancelled') throw new Error('cancel: ' + result.outcome);
    }
    realClock();
    return;
  }
  const target = order.status === 'returned' ? 'delivered' : order.status;
  for (let step = CHAIN.indexOf(row.status) + 1; step >= 1 && step <= CHAIN.indexOf(target); step += 1) {
    const to = CHAIN[step];
    clockAt(times[to]);
    const fresh = await Order.findById(id).lean();
    // An order that waits for the phone call is confirmed on the call before it moves on.
    if (fresh.confirmationStatus === 'unconfirmed') await decideConfirmation({ storeId, orderId: id, actor, request: { result: 'confirmed', note: 'Confirmed on the phone' } });
    await transitionOrder(ctxOf(owner), storeId, id, { status: to, ...(to === 'dispatched' ? { courier: order.courier, trackingNumber: order.trackingNumber, trackingUrl: order.trackingUrl } : {}) });
    await settle(120);
  }
  if (target === 'delivered' && (await Order.findById(id).lean()).paymentStatus !== 'collected') {
    clockAt(times.collected);
    await call(routes.collect.POST, { path: `/api/orders/${id}/payment`, params: { id }, token: await tokenOf(owner), storeId, body: {} });
  }
  realClock();
}

async function afterDelivery(storeId, owner, order, row, times, bySlug) {
  if (!order.after) return;
  const phone = customerPhone(order.customer);
  const number = row.orderId;
  const firstLine = order.lines[0];
  const product = bySlug.get(firstLine.slug);
  if (order.after.kind === 'review') {
    if (await Review.exists({ order: row._id, product: product._id })) return;
    clockAt(times.afterDelivery);
    const [name] = CUSTOMERS[order.customer];
    await call(routes.review.POST, {
      path: `/api/storefront/v1/stores/${storeId}/orders/${number}/reviews`,
      params: { id: storeId, number },
      body: { phone, productId: String(product._id), rating: order.after.rating, title: order.after.title, body: order.after.body, displayName: name.split(' ')[0] + ' ' + name.split(' ')[1][0] + '.' },
    });
    await settle(150);
    realClock();
    return;
  }
  // A return: asked for by the shopper, then decided and handled by the seller.
  let ret = await Return.findOne({ store: storeId, order: row._id }).lean();
  const items = order.lines.map((line) => ({ productId: String(bySlug.get(line.slug)._id), variantId: String(bySlug.get(line.slug).variants[line.variantIndex]._id), quantity: line.qty }));
  if (!ret) {
    clockAt(times.afterDelivery);
    const notes = { damaged: 'The bottle cap was cracked when it arrived.', changed_mind: 'It does not suit me, sorry. Unused, in the box.', wrong_item: 'I ordered a different colour.', other: 'It was a gift and they already have one.' };
    await call(routes.returnCreate.POST, {
      path: `/api/storefront/v1/stores/${storeId}/orders/${number}/returns`,
      params: { id: storeId, number },
      body: { phone, items: order.after.outcome === 'refunded' ? items : items.slice(0, 1), reasonCode: order.after.reasonCode, note: notes[order.after.reasonCode] },
    });
    await settle(150);
    ret = await Return.findOne({ store: storeId, order: row._id }).lean();
  }
  const id = String(ret._id);
  const base = { params: { id: storeId, returnId: id }, storeId };
  const path = (action) => `/api/stores/${storeId}/returns/${id}/${action}`;
  const outcome = order.after.outcome;
  if (outcome === 'rejected' && ret.status === 'requested') {
    clockAt(times.returnApproved);
    await call(routes.returnReject.POST, { ...base, path: path('reject'), token: await tokenOf(owner), body: { reason: 'The item was used and cannot be resold. We have offered a free strap or bottle refill instead.' } });
  }
  if ((outcome === 'approved' || outcome === 'refunded') && ret.status === 'requested') {
    clockAt(times.returnApproved);
    await call(routes.returnApprove.POST, { ...base, path: path('approve'), token: await tokenOf(owner) });
    ret = await Return.findById(id).lean();
  }
  if (outcome === 'refunded' && ret.status === 'approved') {
    clockAt(times.returnReceived);
    await call(routes.returnReceive.POST, { ...base, path: path('receive'), token: await tokenOf(owner), body: { items: items.map((item) => ({ ...item, restock: true })) } });
    ret = await Return.findById(id).lean();
  }
  if (outcome === 'refunded' && ret.status === 'received') {
    clockAt(times.refunded);
    // The full refund the seller is offered: the app's own cap (the line value after any discount, plus its share of tax).
    const siblings = await Return.find({ store: storeId, order: row._id, status: { $in: ['received', 'refunded'] } }).lean();
    const amount = (refundCapFor(ret, await Order.findById(row._id).lean(), siblings) ?? 0) - (ret.refundAmount ?? 0);
    if (amount > 0) await call(routes.returnRefund.POST, { ...base, path: path('refund'), token: await tokenOf(owner), body: { amount, method: 'jazzcash', reference: 'JC-' + row.orderId } });
  }
  await settle(150);
  realClock();
}

// ------------------------------------------------------------------ counter sales (POS)
async function counterSales(storeId, owner, spec, shifts, bySlug) {
  for (const shift of shifts) {
    const keys = shift.sales.map((sale) => sale.key);
    const done = await Order.countDocuments({ store: storeId, idempotencyKey: { $in: keys } });
    if (done === keys.length && !(await PosShift.exists({ store: storeId, status: 'open' }))) continue;
    const opensAt = NOW - shift.daysAgo * DAY - (NOW % DAY) + (shift.openHour - 5) * 3_600_000;
    clockAt(opensAt);
    let open = await PosShift.findOne({ store: storeId, status: 'open' }).lean();
    if (!open) {
      await call(routes.shifts.POST, { path: `/api/stores/${storeId}/pos/shifts`, params: { id: storeId }, token: await tokenOf(owner), storeId, body: { register: shift.register, startingCash: shift.startingCash } });
      open = await PosShift.findOne({ store: storeId, status: 'open' }).lean();
    }
    for (const sale of shift.sales) {
      if (await Order.exists({ store: storeId, idempotencyKey: sale.key })) continue;
      clockAt(opensAt + sale.minutes * 60_000);
      const lines = sale.lines.map((line) => ({ productId: String(bySlug.get(line.slug)._id), variantId: String(bySlug.get(line.slug).variants[line.variantIndex]._id), qty: line.qty }));
      await call(routes.sales.POST, { path: `/api/stores/${storeId}/pos/sales`, params: { id: storeId }, token: await tokenOf(owner), storeId, headers: { 'idempotency-key': sale.key }, body: { lines, payments: sale.payments } });
      await settle(120);
    }
    clockAt(opensAt + shift.closeAfterMinutes * 60_000);
    const current = await PosShift.findById(open._id).lean();
    // The cashier counts exactly what the drawer should hold: the starting cash plus the cash sales of the shift.
    await call(routes.shiftClose.POST, { path: `/api/stores/${storeId}/pos/shifts/${open._id}/close`, params: { id: storeId, shiftId: String(open._id) }, token: await tokenOf(owner), storeId, body: { countedCash: shift.expectedCash, revision: current.revision ?? 0 } });
    realClock();
  }
}

// ------------------------------------------------------------------ words: blog, page, contact, ticket
async function ensureWords(storeId, owner, spec, mediaId) {
  if (!(await StoreArticle.exists({ store: storeId, slug: spec.article.slug }))) {
    const { article } = spec;
    await call(routes.articles.POST, { path: '/api/storeArticles', token: await tokenOf(owner), storeId, body: { title: article.title, slug: article.slug, excerpt: article.excerpt, content: article.content, coverImage: mediaId(article.cover), status: 'published', tags: article.tags } });
  }
  if (!(await StorePage.exists({ store: storeId, slug: spec.page.slug }))) {
    await call(routes.pages.POST, { path: '/api/storePages', token: await tokenOf(owner), storeId, body: { title: spec.page.title, slug: spec.page.slug, body: spec.page.body, status: 'published', showInFooter: true } });
  }
  for (const [position, message] of spec.contact.entries()) {
    let row = await ContactMessage.findOne({ store: storeId, message: message.message }).lean();
    if (!row) {
      clockAt(NOW - (6 - position * 4) * DAY);
      const [name] = CUSTOMERS[message.customer];
      await call(routes.contact.POST, { path: `/api/storefront/v1/stores/${storeId}/contact`, params: { id: storeId }, body: { name, email: customerEmail(message.customer), phone: customerPhone(message.customer), message: message.message, consent: true } });
      row = await ContactMessage.findOne({ store: storeId, message: message.message }).lean();
      realClock();
    }
    if (message.reply && row.status !== 'replied') {
      clockAt(NOW - (6 - position * 4) * DAY + 3 * 3_600_000);
      await call(routes.contactReply.POST, { path: `/api/contactMessages/${row._id}/reply`, params: { id: String(row._id) }, token: await tokenOf(owner), storeId, body: { revision: row.revision ?? 0, text: message.reply } });
      realClock();
    }
  }
  if (!(await SupportTicket.exists({ store: storeId, subject: spec.ticket.subject }))) {
    clockAt(NOW - 3 * DAY);
    await call(routes.tickets.POST, { path: '/api/tickets', token: await tokenOf(owner), body: { subject: spec.ticket.subject, message: spec.ticket.message, store: storeId } });
    realClock();
  }
}

// ------------------------------------------------------------------ visitor counters
async function ensureCounters(storeId, spec, orders) {
  if (await DailyStat.exists({ store: storeId, visits: { $gt: 0 } })) return false;
  for (const day of planCounters(spec, orders, NOW)) {
    const at = (minute) => new RealDate(Date.parse(day.day + 'T04:00:00.000Z') + minute * 60_000);
    const write = async (event, count, slugAt) => {
      for (let i = 0; i < count; i += 1) await recordStorefrontEvent(storeId, event, slugAt ? slugAt(i) : undefined, at(i % 700));
    };
    await write('page_view', day.visits);
    await write('product_view', day.productViews, (i) => day.views[i]);
    await write('add_to_cart', day.addToCart);
    await write('checkout_start', day.checkoutStarts);
  }
  return true;
}

// ------------------------------------------------------------------ manifest
async function manifestEntry(storeId, spec, owner) {
  const ids = async (model, filter) => (await model.find(filter).select('_id').sort({ _id: 1 }).lean()).map((row) => String(row._id));
  const media = await Media.find({ store: storeId }).select('_id cloudinaryPublicId url').sort({ _id: 1 }).lean();
  return {
    id: storeId,
    name: spec.name,
    slug: spec.slug,
    theme: spec.theme,
    ownerEmail: owner.email,
    categories: await ids(Category, { store: storeId }),
    products: await ids(Product, { store: storeId, deletedAt: null }),
    media: media.map((row) => String(row._id)),
    cloudinaryPublicIds: media.map((row) => row.cloudinaryPublicId),
    mediaUrls: media.map((row) => row.url),
    orders: await ids(Order, { store: storeId, channel: { $ne: 'pos' } }),
    posSales: await ids(Order, { store: storeId, channel: 'pos' }),
    posShifts: await ids(PosShift, { store: storeId }),
    returns: await ids(Return, { store: storeId }),
    reviews: await ids(Review, { store: storeId }),
    discounts: await ids(Discount, { store: storeId }),
    articles: await ids(StoreArticle, { store: storeId }),
    pages: await ids(StorePage, { store: storeId }),
    contactMessages: await ids(ContactMessage, { store: storeId }),
    tickets: await ids(SupportTicket, { store: storeId }),
    alerts: await ids(SellerAlert, { store: storeId }),
  };
}

// ------------------------------------------------------------------ run
async function main() {
  const mongoose = await connectSellerDb();
  const db = mongoose.connection.db;
  await platformDefaults(db);

  const owners = new Map();
  for (const spec of ACCOUNTS) {
    const user = await account(spec);
    await growth(user);
    owners.set(spec.key, user);
  }

  const manifest = {
    note: 'Example stores (Sprint 15 phase 5D). Invented data for screenshots; throwaway database only. Remove with scripts/cleanup-example-stores.mjs.',
    database: databaseNameOf(uri),
    generatedAt: new RealDate(NOW).toISOString(),
    media: args.media === 'local' ? { mode: 'local', base: args.mediaBase, dir: resolve(args.mediaDir) } : { mode: 'cloudinary', folder: 'example-stores' },
    password: EXAMPLE_PASSWORD,
    accounts: [...owners.entries()].map(([key, user]) => ({ key, id: String(user._id), name: user.name, email: user.email, plan: 'growth' })),
    stores: {},
  };

  for (const spec of STORES) {
    const owner = owners.get(spec.account);
    const storeId = await ensureStore(owner, spec);
    await removeStarterItems(storeId, owner);
    // The shop was set up about seven weeks ago. Its name first, so the logo the branding route records carries it.
    clockAt(NOW - 47 * DAY);
    await call(routes.store.PATCH, { method: 'PATCH', path: `/api/stores/${storeId}`, params: { id: storeId }, token: await tokenOf(owner), body: { profile: { name: spec.name } } });
    realClock();
    // Uploads at the real time (a Cloudinary signature carries a timestamp).
    const media = await ensureMedia(storeId, owner, spec);
    const mediaId = (key) => {
      const id = media.get(key);
      if (!id) throw new Error(spec.key + ': no picture ' + key);
      return id;
    };
    // Settings, catalogue and going live happen then too, before the first order.
    clockAt(NOW - 47 * DAY);
    await call(routes.store.PATCH, { method: 'PATCH', path: `/api/stores/${storeId}`, params: { id: storeId }, token: await tokenOf(owner), body: settingsRequest(spec, mediaId) });
    await removeReplacedLogo(storeId, owner);
    await ensureCatalogue(storeId, owner, spec, mediaId);
    const storeDoc = await Store.findById(storeId).lean();
    if (storeDoc.status !== 'active') await call(routes.goLive.POST, { path: `/api/stores/${storeId}/go-live`, params: { id: storeId }, token: await tokenOf(owner), storeId });
    realClock();

    const bySlug = new Map((await Product.find({ store: storeId, deletedAt: null }).lean()).map((row) => [row.slug, row]));
    const { pos, orders } = planStore(spec);
    await counterSales(storeId, owner, spec, pos, bySlug);
    const timeline = orders.map((order) => ({ order, times: orderTimes(order, NOW) })).sort((a, b) => a.times.placed - b.times.placed);
    for (const { order, times } of timeline) {
      const row = await placeOrder(storeId, spec, order, bySlug, times);
      await progressOrder(storeId, owner, order, row, times);
      await afterDelivery(storeId, owner, order, await Order.findById(row._id).lean(), times, bySlug);
    }
    await ensureWords(storeId, owner, spec, mediaId);
    const counted = await ensureCounters(storeId, spec, orders);
    await settle(1500);
    manifest.stores[spec.key] = await manifestEntry(storeId, spec, owner);
    const entry = manifest.stores[spec.key];
    say(`${spec.name}: products ${entry.products.length}, online orders ${entry.orders.length}, POS sales ${entry.posSales.length}, returns ${entry.returns.length}, reviews ${entry.reviews.length}, media ${entry.media.length}, alerts ${entry.alerts.length}${counted ? ', visitor counters written' : ''}`);
  }

  const problems = manifestProblems(manifest);
  mkdirSync(dirname(resolve(args.manifest)), { recursive: true });
  writeFileSync(resolve(args.manifest), JSON.stringify(manifest, null, 2) + '\n');
  say('manifest: ' + resolve(args.manifest) + (problems.length === 0 ? ' (complete)' : ' (INCOMPLETE: ' + problems.join('; ') + ')'));
  await mongoose.disconnect();
  if (problems.length > 0) process.exitCode = 4;
}

main().then(
  () => process.exit(process.exitCode ?? 0),
  (err) => {
    realClock();
    console.error('seed failed:', err?.stack ?? err?.message ?? err);
    process.exit(1);
  },
);

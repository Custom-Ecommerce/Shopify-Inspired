import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { resetRateLimits } from '@/lib/storefront/rate-limit';
import { CARD_CLAUSE, marketingPaymentCopy } from '../../../storefront/lib/marketing-payments';
import { makeView } from '../../../storefront/lib/site-content-chain';
import { faqModel, featuresModel, stepsModel } from '../../../storefront/lib/site-view';
import { buildSeedSections } from '../../../../packages/contracts/src/site-content-seed';
import { readPublicSiteContent } from '../../../../packages/contracts/src/site-content';

// Sprint 15 phase 1 (card wording): the marketing site mentions card payment only while the platform takes card checkout (the check the checkout itself uses).
// Part 1: the wording of both states, as the FAQ, the steps and the features page print it. Part 2: the public endpoint that tells the marketing site which state it is.

// Sprint 15 phase 3: the words are the admin-managed site content (its bundled seed here); the payment wording is still never in the content, a row only points at it.
const site = makeView(readPublicSiteContent({ sections: buildSeedSections({ themeSlugs: ['stiletto', 'milli', 'rang', 'noor'] }) }), 'seed');
const faqAnswer = (cardCheckout: boolean) => faqModel(site, marketingPaymentCopy(cardCheckout))!.items.find((item) => item.question === 'How does Cash on Delivery work?')!.answer;
const lastStep = (cardCheckout: boolean) => stepsModel(site, marketingPaymentCopy(cardCheckout))!.items.at(-1)!.description;
const paymentsCard = (cardCheckout: boolean) => featuresModel(site, marketingPaymentCopy(cardCheckout))!.items.find((item) => item.title === 'Cash on Delivery and prices in rupees')!.description;
const everyMarketingString = (cardCheckout: boolean): string[] => {
  const copy = marketingPaymentCopy(cardCheckout);
  return [
    ...faqModel(site, copy)!.items.flatMap((item) => [item.question, item.answer]),
    ...stepsModel(site, copy)!.items.flatMap((step) => [step.title, step.description]),
    ...featuresModel(site, copy)!.items.flatMap((feature) => [feature.title, feature.description, feature.detail]),
  ];
};

test('switch off: the FAQ, the steps and the features card speak of Cash on Delivery only, and the word card appears nowhere', () => {
  assert.equal(
    faqAnswer(false),
    "Cash on Delivery is built in: the shopper pays when the order arrives. For each Cash on Delivery order, Markazify prepares a WhatsApp message in English and Urdu. You send it from your own WhatsApp and note the customer's answer on the order before you dispatch.",
  );
  assert.equal(lastStep(false), 'Your store is ready to sell. Shoppers can order and pay cash on delivery.');
  assert.equal(paymentsCard(false), 'Shoppers pay when the order arrives. Your prices and totals are in PKR.');
  for (const text of everyMarketingString(false)) {
    assert.ok(!/\bcards?\b|stripe/i.test(text), 'no card wording while the switch is off: ' + text);
    assert.ok(!/ask us whether/i.test(text), text);
  }
});

test('switch on: each of the three strings gains the one clause, and nothing says card is always available', () => {
  assert.equal(CARD_CLAUSE, 'or by card where your store offers it');
  assert.equal(
    faqAnswer(true),
    "Cash on Delivery is built in: the shopper pays when the order arrives, or by card where your store offers it. For each Cash on Delivery order, Markazify prepares a WhatsApp message in English and Urdu. You send it from your own WhatsApp and note the customer's answer on the order before you dispatch.",
  );
  assert.equal(lastStep(true), 'Your store is ready to sell. Shoppers can order and pay cash on delivery, or by card where your store offers it.');
  assert.equal(paymentsCard(true), 'Shoppers pay when the order arrives, or by card where your store offers it. Your prices and totals are in PKR.');
  const mentions = everyMarketingString(true).filter((text) => /\bcards?\b/i.test(text));
  assert.equal(mentions.length, 3, 'exactly the FAQ answer, the step and the features card: ' + mentions.join(' | '));
  for (const text of mentions) {
    assert.ok(text.includes(CARD_CLAUSE), text);
    assert.ok(!/\b(always|every store|all stores|any store)\b/i.test(text), text);
    assert.ok(!/ask us whether/i.test(text), text);
  }
});

test('the two states differ only by the clause: removing it from the switch-on wording gives the switch-off wording', () => {
  const off = marketingPaymentCopy(false);
  const on = marketingPaymentCopy(true);
  for (const key of Object.keys(off) as Array<keyof typeof off>) {
    assert.equal(on[key].replace(`, ${CARD_CLAUSE}`, ''), off[key], key);
    assert.notEqual(on[key], off[key], key);
  }
});

test('anything but exactly true is the Cash on Delivery wording', () => {
  assert.deepEqual(marketingPaymentCopy(undefined as unknown as boolean), marketingPaymentCopy(false));
  assert.deepEqual(marketingPaymentCopy('true' as unknown as boolean), marketingPaymentCopy(false));
});

// ----------------------------------------------------------------------------------------------------------------- the endpoint

type Handler = (request: NextRequest) => Promise<Response>;
let GET: Handler;
const KEYS = ['CARD_CHECKOUT_ENABLED', 'STRIPE_SECRET_KEY', 'STRIPE_ORDER_WEBHOOK_SECRET', 'STOREFRONT_URL'] as const;
let saved: Record<string, string | undefined>;

before(async () => {
  GET = (await import('../src/app/api/storefront/v1/platform-payments/route')).GET;
});

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
  for (const key of KEYS) delete process.env[key];
  resetRateLimits();
});

afterEach(() => {
  for (const key of KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

const call = () => GET(new NextRequest('http://localhost/api/storefront/v1/platform-payments', { headers: { 'x-forwarded-for': '203.0.113.9' } }));
const turnOn = () => {
  process.env.CARD_CHECKOUT_ENABLED = 'true';
  process.env.STRIPE_SECRET_KEY = 'sk_test_unit_only';
  process.env.STRIPE_ORDER_WEBHOOK_SECRET = 'whsec_unit_only';
  process.env.STOREFRONT_URL = 'https://markazify.example';
};

test('GET platform-payments: nothing set is off', async () => {
  const res = await call();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { data: { cardCheckout: false } });
  assert.match(res.headers.get('cache-control') ?? '', /public, max-age=60/);
});

test('GET platform-payments: on only when the switch AND the Stripe settings are all there (the checkout\'s own check)', async () => {
  turnOn();
  assert.deepEqual(await (await call()).json(), { data: { cardCheckout: true } });
  for (const missing of KEYS) {
    turnOn();
    delete process.env[missing];
    assert.deepEqual(await (await call()).json(), { data: { cardCheckout: false } }, 'off without ' + missing);
  }
  turnOn();
  process.env.CARD_CHECKOUT_ENABLED = 'yes';
  assert.deepEqual(await (await call()).json(), { data: { cardCheckout: false } }, 'only "true" or "1" switch it on');
});

test('GET platform-payments: the answer is the boolean and nothing else, never a key or a setting', async () => {
  turnOn();
  const text = await (await call()).text();
  assert.deepEqual(JSON.parse(text), { data: { cardCheckout: true } });
  assert.ok(!text.includes('sk_test_unit_only') && !text.includes('whsec_unit_only') && !text.includes('markazify.example'));
});

test('GET platform-payments is rate limited', async () => {
  let last = 200;
  for (let i = 0; i < 301; i++) last = (await call()).status;
  assert.equal(last, 429);
});

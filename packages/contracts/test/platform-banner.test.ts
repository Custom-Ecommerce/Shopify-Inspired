import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PLATFORM_BANNER,
  PLATFORM_BANNER_TEXT_MAX,
  PLATFORM_BANNER_VISIBLE_FIELDS,
  cleanBannerText,
  isSafeBannerLink,
  platformBannerReachCount,
  platformBannerReaches,
  platformBannerState,
  platformBannerUpdateRequestSchema,
  publicPlatformBannerSchema,
  readStoredPlatformBanner,
  toPublicPlatformBanner,
  type PlatformBanner,
} from '../src/platform-banner';

// S11-B9c (D-132): the rules of the platform's announcement bar. Pure.

const request = {
  enabled: true,
  textEn: 'Sale week on Markazify',
  textUr: 'سیل ویک',
  linkUrl: 'https://example.com/sale',
  buttonEn: 'See more',
  buttonUr: null,
  style: 'info',
  scroll: false,
  startsAt: null,
  endsAt: null,
  audience: { mode: 'all', planKeys: [] },
  dismissible: true,
  revision: 0,
  reason: 'launch',
};

const problemsOf = (change: Record<string, unknown>): string[] => {
  const parsed = platformBannerUpdateRequestSchema.safeParse({ ...request, ...change });
  return parsed.success ? [] : parsed.error.issues.map((issue) => String(issue.path[0] ?? 'body'));
};

const live: PlatformBanner = { ...DEFAULT_PLATFORM_BANNER, enabled: true, textEn: 'Hello', version: 3, revision: 5 };

test('a good save parses: text cleaned, empty optional fields become null, plans sorted once', () => {
  const parsed = platformBannerUpdateRequestSchema.parse({ ...request, textEn: '  Big\n\tsale‮ now  ', textUr: '   ', audience: { mode: 'plans', planKeys: ['pro', 'free', 'pro'] } });
  assert.equal(parsed.textEn, 'Big sale now');
  assert.equal(parsed.textUr, null);
  assert.deepEqual(parsed.audience, { mode: 'plans', planKeys: ['free', 'pro'] });
  assert.deepEqual(platformBannerUpdateRequestSchema.parse({ ...request, audience: { mode: 'all', planKeys: ['pro'] } }).audience, { mode: 'all', planKeys: [] });
});

test('lengths, markup and unknown fields are refused', () => {
  assert.deepEqual(problemsOf({ textEn: 'x'.repeat(PLATFORM_BANNER_TEXT_MAX) }), []);
  assert.deepEqual(problemsOf({ textEn: 'x'.repeat(PLATFORM_BANNER_TEXT_MAX + 1) }), ['textEn']);
  assert.deepEqual(problemsOf({ textUr: 'x'.repeat(PLATFORM_BANNER_TEXT_MAX + 1) }), ['textUr']);
  assert.deepEqual(problemsOf({ textEn: '<b>x</b>' }), ['textEn']);
  assert.deepEqual(problemsOf({ buttonEn: 'x'.repeat(31) }), ['buttonEn']);
  assert.deepEqual(problemsOf({ revision: -1 }), ['revision']);
  assert.ok(!platformBannerUpdateRequestSchema.safeParse({ ...request, extra: 1 }).success);
  assert.deepEqual(problemsOf({ reason: '  ' }), ['reason']);
});

test('a banner cannot be switched on without English text; a link and its label go together; the end is after the start', () => {
  assert.deepEqual(problemsOf({ textEn: '' }), ['textEn']);
  assert.deepEqual(problemsOf({ textEn: '', enabled: false }), []);
  assert.deepEqual(problemsOf({ buttonEn: null }), ['buttonEn']);
  assert.deepEqual(problemsOf({ linkUrl: null }), ['linkUrl']);
  assert.deepEqual(problemsOf({ linkUrl: null, buttonEn: null }), []);
  assert.deepEqual(problemsOf({ startsAt: '2026-12-02T00:00:00.000Z', endsAt: '2026-12-01T00:00:00.000Z' }), ['endsAt']);
  assert.deepEqual(problemsOf({ startsAt: 'tomorrow' }), ['startsAt']);
  assert.deepEqual(problemsOf({ audience: { mode: 'plans', planKeys: [] } }), ['audience']);
});

test('only https without credentials, or a path of the store, is a link', () => {
  for (const good of ['https://example.com', 'https://example.com/a?b=1#c', '/products', '/', '/pages/sale?x=1']) assert.ok(isSafeBannerLink(good), good);
  for (const bad of ['http://example.com', 'javascript:alert(1)', 'data:text/html,x', '//evil.test', '/\\evil.test', 'https://user:pass@example.com', 'products', '', 'https://', '/a b', 'https://example.com/"x']) {
    assert.ok(!isSafeBannerLink(bad), bad);
  }
  assert.deepEqual(problemsOf({ linkUrl: 'http://example.com' }), ['linkUrl']);
});

test('cleanBannerText removes controls and invisible direction marks', () => {
  assert.equal(cleanBannerText('a\u0000b​c⁦d﻿'), 'a b c d');
});

test('a stored value is read safely: nothing, junk and a broken date all read as off', () => {
  assert.deepEqual(readStoredPlatformBanner(undefined), DEFAULT_PLATFORM_BANNER);
  assert.deepEqual(readStoredPlatformBanner('x'), DEFAULT_PLATFORM_BANNER);
  assert.equal(readStoredPlatformBanner({ enabled: true, textEn: 'Hi', endsAt: 'soon' }).enabled, false);
  assert.equal(readStoredPlatformBanner({ enabled: true, textEn: 'Hi', audience: { mode: 'plans', planKeys: [] } }).enabled, false);
  assert.equal(readStoredPlatformBanner({ enabled: true, textEn: 'Hi', audience: { mode: 'someone' } }).enabled, false);
  const read = readStoredPlatformBanner({ enabled: true, textEn: 'Hi', linkUrl: 'javascript:1', buttonEn: 'Go', version: 4 });
  assert.equal(read.linkUrl, null);
  assert.equal(read.buttonEn, null);
  assert.equal(read.dismissible, true);
  assert.equal(read.version, 4);
  assert.equal(read.revision, 0, 'no revision stored reads as 0');
  assert.equal(readStoredPlatformBanner({ revision: 9 }).revision, 9);
});

test('the state follows the switch and the dates', () => {
  const now = new Date('2026-12-10T00:00:00.000Z');
  assert.equal(platformBannerState(DEFAULT_PLATFORM_BANNER, now), 'off');
  assert.equal(platformBannerState({ ...live, textEn: '' }, now), 'off');
  assert.equal(platformBannerState(live, now), 'live');
  assert.equal(platformBannerState({ ...live, startsAt: '2026-12-11T00:00:00.000Z' }, now), 'scheduled');
  assert.equal(platformBannerState({ ...live, startsAt: '2026-12-10T00:00:00.000Z' }, now), 'live');
  assert.equal(platformBannerState({ ...live, endsAt: '2026-12-10T00:00:00.000Z' }, now), 'ended');
  assert.equal(platformBannerState({ ...live, endsAt: '2026-12-10T00:00:01.000Z' }, now), 'live');
});

test('the audience: all takes every store; plans only those plans, never an unknown plan', () => {
  assert.equal(platformBannerReaches(live, null), true);
  const paid: PlatformBanner = { ...live, audience: { mode: 'plans', planKeys: ['pro'] } };
  assert.equal(platformBannerReaches(paid, 'pro'), true);
  assert.equal(platformBannerReaches(paid, 'free'), false);
  assert.equal(platformBannerReaches(paid, null), false);
  assert.equal(platformBannerReachCount({ stores: 5, byPlan: { free: 3, pro: 2 } }, { mode: 'all', planKeys: [] }), 5);
  assert.equal(platformBannerReachCount({ stores: 5, byPlan: { free: 3, pro: 2 } }, { mode: 'plans', planKeys: ['pro', 'pro', 'x'] }), 2);
  assert.equal(platformBannerReachCount({ stores: 5, byPlan: null }, { mode: 'plans', planKeys: ['pro'] }), null);
});

test('only what a shopper sees counts for the version: not the switch, the dates, the audience or the close option', () => {
  assert.deepEqual([...PLATFORM_BANNER_VISIBLE_FIELDS], ['textEn', 'textUr', 'linkUrl', 'buttonEn', 'buttonUr', 'style', 'scroll']);
});

test('a storefront is told only what it draws', () => {
  const shown = toPublicPlatformBanner({ ...live, startsAt: '2026-12-01T00:00:00.000Z', audience: { mode: 'plans', planKeys: ['pro'] } });
  assert.deepEqual(Object.keys(shown).sort(), ['buttonEn', 'buttonUr', 'dismissible', 'linkUrl', 'scroll', 'style', 'textEn', 'textUr', 'version']);
  assert.ok(publicPlatformBannerSchema.safeParse(shown).success);
  assert.ok(!publicPlatformBannerSchema.safeParse({ ...shown, audience: {} }).success, 'strict: an extra field never passes');
});

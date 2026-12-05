import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORE_CONTENT_KEYS, storeContentUpdateSchema, storeSettingsUpdateSchema } from '../src/store-settings';
import { storefrontProductSummarySchema } from '../src/storefront';
import { THEME_CONFIG_DEFAULTS, resolveThemeConfig, storefrontThemeConfigSchema, toStorefrontThemeConfig } from '../src/theme-config';
import { categoryUpdateRequestSchema } from '../src/category';

// S11-B9a (D-130, D-131): the storefront content group, the phone hero and About switch, and the category picture. Everything is optional and additive.

const ID = '65a0000000000000000c0001';

test('every content field is optional plain text or a media id; empty clears; unknown keys and markup are refused', () => {
  assert.deepEqual([...STORE_CONTENT_KEYS].sort(), ['aboutImage', 'aboutText', 'aboutTitle', 'favicon', 'footerNote', 'openingHours', 'tagline']);
  assert.deepEqual(storeContentUpdateSchema.parse({}), {});
  assert.deepEqual(storeContentUpdateSchema.parse({ tagline: '  A   shop ', aboutText: '', favicon: null, aboutImage: ID }), { tagline: 'A shop', aboutText: null, favicon: null, aboutImage: ID });
  for (const bad of [{ tagline: 'a<b' }, { tagline: 'x'.repeat(121) }, { aboutTitle: 'x'.repeat(81) }, { openingHours: 'x'.repeat(121) }, { favicon: 'abc' }, { other: 1 }]) {
    assert.equal(storeContentUpdateSchema.safeParse(bad).success, false, JSON.stringify(bad));
  }
  assert.equal(storeSettingsUpdateSchema.safeParse({ content: { footerNote: 'Since 2019' } }).success, true);
});

test('the phone hero and About switch default to none and on, for old documents and old backends alike', () => {
  const old = resolveThemeConfig({ heroTitle: 'Eid' });
  assert.deepEqual([old.heroImageMobile, old.showAbout], [null, true]);
  const pub = toStorefrontThemeConfig(resolveThemeConfig({ heroImageMobile: ID }), null, 'https://res.cloudinary.com/x/m.png');
  assert.equal(pub.heroImageMobileUrl, 'https://res.cloudinary.com/x/m.png');
  assert.equal('heroImageMobile' in pub, false);
  const { heroImageMobileUrl: _url, showAbout: _about, ...older } = toStorefrontThemeConfig(THEME_CONFIG_DEFAULTS, null);
  const parsed = storefrontThemeConfigSchema.parse(older);
  assert.deepEqual([parsed.heroImageMobileUrl, parsed.showAbout], [null, true]);
});

test('a category picture is a media id or null, and featured is optional on the wire', () => {
  assert.equal(categoryUpdateRequestSchema.safeParse({ banner: ID }).success, true);
  assert.equal(categoryUpdateRequestSchema.safeParse({ banner: null }).success, true);
  assert.equal(categoryUpdateRequestSchema.safeParse({ banner: 'nope' }).success, false);
  assert.equal(storefrontProductSummarySchema.shape.featured.safeParse(undefined).success, true);
  assert.equal(storefrontProductSummarySchema.shape.featured.safeParse('yes').success, false);
});

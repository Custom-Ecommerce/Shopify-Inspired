import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STORE_SLUG_MAX_LENGTH, STORE_SLUG_MIN_LENGTH, checkStoreSlug } from '@markaz/platform-kit/reservation';
import { slugForAttempt, slugWithSuffix, slugify } from '../src/lib/workspace';

const LONG_NAME = 'The Very Long Named Lahore Embroidered Lawn And Chiffon House';

test('a generated slug never passes the platform limit, and never ends on a hyphen', () => {
  const slug = slugify(LONG_NAME);
  assert.ok(slug.length <= STORE_SLUG_MAX_LENGTH);
  assert.equal(checkStoreSlug(slug).ok, true);
  assert.equal(slugify('a'.repeat(29) + ' b c').endsWith('-'), false);
});

test('the retry after a taken slug stays inside the limit, even from a base at the limit', () => {
  const base = slugify(LONG_NAME);
  const retried = slugWithSuffix(base, 'x7k2');
  assert.ok(retried.length <= STORE_SLUG_MAX_LENGTH);
  assert.ok(retried.endsWith('-x7k2'));
  assert.equal(checkStoreSlug(retried).ok, true);
  assert.ok(slugWithSuffix('a'.repeat(25) + '-bcd', 'toolongsuffix').length <= STORE_SLUG_MAX_LENGTH);
  assert.equal(slugWithSuffix('a'.repeat(24) + '-bcd', 'x7k2').includes('--'), false);
});

test('S11-B9a: a store named after a theme or another reserved word never gets that word as its slug', () => {
  for (const name of ['Noor', 'Milli', 'Rang', 'Stiletto', 'Shop', 'Store', 'Admin', 'Demo', 'ab']) {
    const base = slugify(name);
    const slug = slugForAttempt(base, 0);
    assert.notEqual(slug, base, name);
    assert.ok(slug.startsWith(base + '-'), slug);
    assert.equal(checkStoreSlug(slug).ok, true, slug);
  }
  // An ordinary name keeps its own slug on the first try and gets a suffix only when that is taken.
  assert.equal(slugForAttempt('noor-collection', 0), 'noor-collection');
  assert.match(slugForAttempt('noor-collection', 1, () => 0.5), /^noor-collection-[a-z0-9]{1,4}$/);
});

test('a name too short for a slug falls back to one the storefront accepts', () => {
  assert.equal(slugify('ab'), 'store');
  assert.ok(slugify('ab').length >= STORE_SLUG_MIN_LENGTH);
});

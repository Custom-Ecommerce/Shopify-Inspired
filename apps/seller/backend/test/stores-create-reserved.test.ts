import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { signSession } from '@/lib/services';
import { SELLER_AUDIENCE } from '@/lib/accounts';

// S11-VERIFY V-12: POST /api/stores refuses a slug the storefront answers itself (a theme name or another reserved word) before it reads a database. The
// generated slugs of the workspace route are covered in store-slug.test.ts. No database: the refusal comes first, and an accepted slug stops at the
// database (stubbed address, 503), which proves the reserved word never got that far.

const SECRET = 'test-secret-for-reserved-slugs-0123456789abcdef';
const ADMIN = '65a0000000000000000000ad';
const OWNER = '65a0000000000000000000a1';
let POST: (request: NextRequest) => Promise<Response>;
let token = '';

before(async () => {
  process.env.SELLER_AUTH_SECRET = SECRET;
  process.env.SELLER_MONGODB_URI = 'mongodb://stub.invalid/seller';
  token = await signSession({ sub: ADMIN, role: 'admin' }, SECRET, SELLER_AUDIENCE);
  POST = (await import('../src/app/api/stores/route')).POST as typeof POST;
});

const create = (slug: string) =>
  POST(
    new NextRequest('http://localhost:4001/api/stores', {
      method: 'POST',
      headers: { authorization: 'JWT ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'A store', slug, owner: OWNER }),
    }),
  );

test('a theme name or another reserved word is refused as a store slug, with the reason', async () => {
  for (const slug of ['noor', 'milli', 'rang', 'stiletto', 'admin', 'www']) {
    const response = await create(slug);
    assert.equal(response.status, 400, slug);
    assert.match(JSON.stringify(await response.json()), /reserved word/, slug);
  }
});

test('an ordinary slug passes the check and goes on to the database (here a stub address, so 503)', async () => {
  const response = await create('noor-gulzar');
  assert.notEqual(response.status, 400);
  assert.equal(/reserved word/.test(JSON.stringify(await response.json().catch(() => ({})))), false);
});

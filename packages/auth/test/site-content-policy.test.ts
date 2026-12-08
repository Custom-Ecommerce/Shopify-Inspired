import { test } from 'node:test';
import assert from 'node:assert/strict';
import { can } from '../src/can';
import { ADMIN_SITE_CONTENT_WRITABLE_FIELDS, SITE_CONTENT_PUBLIC_FIELDS } from '../src/policy';
import { ADMIN_CAPABILITIES, ADMIN_LEVELS, adminCan } from '../src/admin-levels';

// Sprint 15 phase 3: the siteContent and siteContentVersions policy rows, and who holds the four content capabilities.

test('siteContent: the admin console and the seed write it, the public reads the published copy only, nobody deletes it', () => {
  for (const field of ADMIN_SITE_CONTENT_WRITABLE_FIELDS) {
    assert.equal(can('admin', 'update', 'siteContent', [field]), true, field);
    assert.equal(can('admin', 'create', 'siteContent', [field]), true, field);
  }
  assert.equal(can('admin', 'update', 'siteContent', ['draft', 'createdAt']), false);
  assert.equal(can('admin', 'update', 'siteContent', ['draft', 'secret']), false);
  assert.equal(can('system', 'create', 'siteContent', ['key', 'draft', 'published']), true);
  for (const actor of ['seller', 'public'] as const) {
    assert.equal(can(actor, 'create', 'siteContent', ['key']), false, actor);
    assert.equal(can(actor, 'update', 'siteContent', ['draft']), false, actor);
  }
  assert.equal(can('seller', 'read', 'siteContent'), false);
  for (const field of SITE_CONTENT_PUBLIC_FIELDS) assert.equal(can('public', 'read', 'siteContent', [field]), true, field);
  for (const field of ['draft', 'revision', 'updatedBy', 'publishedBy', 'publishedVersion']) assert.equal(can('public', 'read', 'siteContent', [field]), false, 'public must not read ' + field);
  for (const actor of ['admin', 'system', 'seller', 'public'] as const) assert.equal(can(actor, 'delete', 'siteContent'), false, actor);
});

test('siteContentVersions: the admin and the system add a version, nobody changes one, only the system prunes, the public has no row', () => {
  assert.equal(can('admin', 'create', 'siteContentVersions', ['key', 'version', 'content']), true);
  assert.equal(can('admin', 'read', 'siteContentVersions'), true);
  for (const actor of ['admin', 'system', 'seller', 'public'] as const) assert.equal(can(actor, 'update', 'siteContentVersions', ['content']), false, actor);
  assert.equal(can('system', 'delete', 'siteContentVersions'), true);
  assert.equal(can('admin', 'delete', 'siteContentVersions'), false);
  for (const op of ['read', 'create', 'update', 'delete'] as const) assert.equal(can('public', op, 'siteContentVersions', ['content']), false, op);
});

test('the content capabilities: finance reads; customer support reads and writes; operations also publishes; only the owner publishes the legal documents', () => {
  const table: Record<string, Record<string, boolean>> = {
    owner: { 'content.read': true, 'content.write': true, 'content.publish': true, 'legal.publish': true },
    operations: { 'content.read': true, 'content.write': true, 'content.publish': true, 'legal.publish': false },
    customer_support: { 'content.read': true, 'content.write': true, 'content.publish': false, 'legal.publish': false },
    finance: { 'content.read': true, 'content.write': false, 'content.publish': false, 'legal.publish': false },
  };
  assert.deepEqual(Object.keys(table).sort(), [...ADMIN_LEVELS].sort());
  for (const [level, caps] of Object.entries(table)) {
    for (const [capability, allowed] of Object.entries(caps)) {
      assert.ok((ADMIN_CAPABILITIES as readonly string[]).includes(capability), capability);
      assert.equal(adminCan(level, capability), allowed, level + ' ' + capability);
    }
  }
  assert.equal(adminCan('superuser', 'content.read'), false);
});

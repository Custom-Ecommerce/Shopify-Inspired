import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error plain .mjs script module without types; tests are not type-checked (tsconfig excludes test)
import * as planNs from '../../../../scripts/lib/migrate-product-channels-plan.mjs';

// Sprint 10 (EP-34.US01.T01, D-121): the planning of scripts/migrate-product-channels.mjs. The script itself is never run by a test (it
// needs a database); what it decides is in this pure module. No database.

type Row = Record<string, unknown>;
const plan = ((planNs as { default?: unknown }).default ?? planNs) as {
  TARGET_CHANNELS: string;
  PENDING_FILTER: Row;
  targetDecision: (name: string, flags: { apply: boolean; iKnowThisIsReal: boolean }) => { ok: boolean; reason: string };
  updateOperation: () => { filter: Row; update: { $set: Row } };
  summaryLines: (input: { apply: boolean; pending: number; inTrash: number; written: number; left: number | null }) => string[];
};

/** How MongoDB reads { channels: null }: a missing field or a stored null. */
const pending = (row: Row): boolean => row.channels === null || row.channels === undefined;

test('old products become online; a product a seller already set is never touched', () => {
  assert.equal(plan.TARGET_CHANNELS, 'online');
  assert.deepEqual(plan.PENDING_FILTER, { channels: null });
  const rows: Row[] = [{ _id: 1 }, { _id: 2, channels: null }, { _id: 3, channels: 'pos' }, { _id: 4, channels: 'both' }, { _id: 5, channels: 'online' }];
  assert.deepEqual(rows.filter(pending).map((row) => row._id), [1, 2]);
  const { filter, update } = plan.updateOperation();
  assert.deepEqual(filter, { channels: null }, 'the write is conditional on the field still being empty, so a repeat changes nothing');
  assert.deepEqual(update, { $set: { channels: 'online' } }, 'only channels is set: no updatedAt, no other field');
});

test('only a throwaway database runs without the explicit flag, for the dry run as well as --apply', () => {
  assert.equal(plan.targetDecision('markaz_throwaway_v1', { apply: true, iKnowThisIsReal: false }).ok, true);
  assert.equal(plan.targetDecision('markaz', { apply: false, iKnowThisIsReal: false }).ok, false);
  assert.equal(plan.targetDecision('markaz', { apply: true, iKnowThisIsReal: false }).ok, false);
  assert.equal(plan.targetDecision('markaz', { apply: true, iKnowThisIsReal: true }).reason, 'confirmed-apply');
  assert.equal(plan.targetDecision('', { apply: false, iKnowThisIsReal: false }).ok, false);
});

test('the dry run says what it would do and prints counts only', () => {
  const dry = plan.summaryLines({ apply: false, pending: 12, inTrash: 2, written: 0, left: null });
  assert.match(dry[0]!, /^DRY RUN/);
  assert.ok(dry.some((line) => line.includes('would set to online: 12')));
  const applied = plan.summaryLines({ apply: true, pending: 12, inTrash: 2, written: 12, left: 0 });
  assert.match(applied[0]!, /^APPLY/);
  assert.ok(applied.some((line) => line.includes('still without a channel: 0')));
  for (const line of [...dry, ...applied]) assert.doesNotMatch(line, /mongodb|:\/\//);
});

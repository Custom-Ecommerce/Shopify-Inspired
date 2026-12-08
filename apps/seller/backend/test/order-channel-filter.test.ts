import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderListFilters, parseOrderListRequest } from '@/lib/orders';

// Sprint 15 phase 5 (C3): the order list can be narrowed to the web store or the counter. Pure: no database.

const STORE = '65a000000000000000000011';

function filtersFor(query: string) {
  const parsed = parseOrderListRequest(new URLSearchParams(query));
  assert.equal(parsed.mode, 'list');
  if (parsed.mode !== 'list') throw new Error('not a list request');
  return orderListFilters(STORE, parsed.query);
}

test('channel=pos keeps only counter sales, in the list and in the tab counts, inside the one store', () => {
  const filters = filtersFor('channel=pos');
  assert.equal(filters.list.channel, 'pos');
  assert.equal(filters.counts.channel, 'pos');
  assert.equal(String(filters.list.store), STORE);
});

test('channel=online is everything that is not a counter sale, so orders from before channels were recorded stay', () => {
  const filters = filtersFor('channel=online&status=pending');
  assert.deepEqual(filters.list.channel, { $ne: 'pos' });
  assert.equal(filters.list.status, 'pending');
  assert.equal('status' in filters.counts, false);
});

test('without the parameter nothing changes; an empty one is not set; any other value is refused', () => {
  assert.equal('channel' in filtersFor('status=pending').list, false);
  assert.equal('channel' in filtersFor('channel=&status=pending').list, false);
  assert.throws(() => parseOrderListRequest(new URLSearchParams('channel=phone')), (err: any) => err.status === 400 && err.code === 'ORDER_QUERY_INVALID');
});

test('a caller with only ?where keeps the old behaviour; channel makes it the new list', () => {
  assert.equal(parseOrderListRequest(new URLSearchParams('where=%7B%7D')).mode, 'legacy');
  assert.equal(parseOrderListRequest(new URLSearchParams('where=%7B%7D&channel=pos')).mode, 'list');
});

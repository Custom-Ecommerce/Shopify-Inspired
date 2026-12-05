// Pure planning for scripts/migrate-product-channels.mjs (Sprint 10, EP-34.US01.T01, D-121). No database, no env, no output.
// Tested by apps/seller/backend/test/migrate-product-channels.test.ts.
//
// Every product saved before Sprint 10 has no channels field. The storefront already reads a missing value as online ({ channels: { $ne:
// 'pos' } } matches it), so this script only makes the stored value match: it writes channels: 'online' where the field is missing or null.

/** The value an old product gets. It is DEFAULT_PRODUCT_CHANNELS in @markaz/contracts (sales-channel.ts). */
export const TARGET_CHANNELS = 'online';

/**
 * May the script run against this database? Only a database whose name contains "throwaway" is allowed by itself. Any other name needs
 * --i-know-this-is-real, for the dry run as well as for --apply (the same rule as the other migrations).
 */
export function targetDecision(databaseName, { apply, iKnowThisIsReal }) {
  const name = String(databaseName ?? '').toLowerCase();
  if (name.includes('throwaway')) return { ok: true, reason: 'safe-name' };
  if (iKnowThisIsReal) return { ok: true, reason: apply ? 'confirmed-apply' : 'confirmed-dry-run' };
  return { ok: false, reason: 'needs-throwaway-name-or-flag' };
}

/** The products still to set: { channels: null } matches a missing field and a stored null. A repeat after --apply finds none. */
export const PENDING_FILTER = Object.freeze({ channels: null });

/**
 * The one write: conditional on the field still being empty, so a product a seller set in the meantime (online, pos or both) is never
 * changed, and a second run changes nothing. Only channels is set; updatedAt is not touched, so an open product tab is not made stale.
 */
export function updateOperation() {
  return { filter: { ...PENDING_FILTER }, update: { $set: { channels: TARGET_CHANNELS } } };
}

/** The lines the script prints: counts only, never an id, a slug, a store or a URI. */
export function summaryLines({ apply, pending, inTrash, written, left }) {
  const lines = [(apply ? 'APPLY' : 'DRY RUN') + ' (writes nothing unless --apply)', '  products without a channel: ' + pending + ' (in trash among them: ' + inTrash + ')'];
  if (apply) {
    lines.push('  set to ' + TARGET_CHANNELS + ': ' + written);
    lines.push('  still without a channel: ' + left);
  } else {
    lines.push('  would set to ' + TARGET_CHANNELS + ': ' + pending);
  }
  return lines;
}

// Pure planning for scripts/migrate-old-themes.mjs (Sprint 11, S11-B1, D-127). No database, no env, no output.
// The theme config rule is NOT here: the caller passes resolveThemeConfig from @markaz/contracts (theme-config.ts), so there is one rule only.
// Tested by apps/seller/backend/test/migrate-old-themes.test.ts.
//
// The three old themes were removed from the repository. These constants are the ONLY place their slugs are still written (D-127): the
// script needs them to find the stores that still hold one.

/** The slugs of the removed themes. */
export const REMOVED_THEME_SLUGS = Object.freeze(['mola', 'gani', 'mustafa']);

/** The theme every such store moves to: Stiletto, the fallback (DEFAULT_THEME_SLUG in @markaz/platform-kit/themes). */
export const TARGET_THEME_SLUG = 'stiletto';

/** How many stores one bulk write holds. */
export const BATCH_SIZE = 500;

/**
 * May the script run against this database? Only a database whose name contains "throwaway" is allowed by itself. Any other name needs
 * --i-know-this-is-real, for the dry run as well as for --apply (the same rule as the phone key backfill).
 */
export function targetDecision(databaseName, { apply, iKnowThisIsReal }) {
  const name = String(databaseName ?? '').toLowerCase();
  if (name.includes('throwaway')) return { ok: true, reason: 'safe-name' };
  if (iKnowThisIsReal) return { ok: true, reason: apply ? 'confirmed-apply' : 'confirmed-dry-run' };
  return { ok: false, reason: 'needs-throwaway-name-or-flag' };
}

/** The filter that finds the stores still to move. Re-running it after --apply finds none. */
export const PENDING_FILTER = Object.freeze({ 'storefront.activeTheme': { $in: [...REMOVED_THEME_SLUGS] } });

/** Only what the plan reads. Nothing else of the store (content, products, settings) is read or written. */
export const PROJECTION = Object.freeze({ 'storefront.activeTheme': 1, 'storefront.themeConfig': 1, isThemeDemo: 1 });

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * @param {Array<{ _id: unknown, isThemeDemo?: unknown, storefront?: { activeTheme?: unknown, themeConfig?: unknown } }>} rows
 * @param {(stored: unknown) => Record<string, unknown>} resolveConfig  resolveThemeConfig from @markaz/contracts: every value that passes its rule
 *   is kept, every other one is the Stiletto default
 * @returns {{ updates: Array<{ id: unknown, from: string, themeConfig?: Record<string, unknown> }>, counts: Record<string, number> }}
 */
export function planThemeMoves(rows, resolveConfig) {
  const updates = [];
  const counts = { seen: 0, toMove: 0, demoStores: 0, configKept: 0, configCleaned: 0, noConfig: 0, notRemoved: 0 };
  for (const slug of REMOVED_THEME_SLUGS) counts['from_' + slug] = 0;
  for (const row of rows) {
    counts.seen += 1;
    const storefront = isPlainObject(row.storefront) ? row.storefront : {};
    const from = typeof storefront.activeTheme === 'string' ? storefront.activeTheme : '';
    if (!REMOVED_THEME_SLUGS.includes(from)) {
      // Already moved (or a race moved it): nothing to do, so a second run changes nothing.
      counts.notRemoved += 1;
      continue;
    }
    const update = { id: row._id, from };
    if (isPlainObject(storefront.themeConfig)) {
      const stored = storefront.themeConfig;
      const resolved = resolveConfig(stored);
      // The config is written back whole and validated: a value that still fits stays, every other one is the Stiletto default.
      update.themeConfig = resolved;
      const unchanged = Object.keys(stored).every((key) => key in resolved && resolved[key] === stored[key]);
      if (unchanged) counts.configKept += 1;
      else counts.configCleaned += 1;
    } else {
      counts.noConfig += 1;
    }
    if (row.isThemeDemo === true) counts.demoStores += 1;
    counts['from_' + from] += 1;
    counts.toMove += 1;
    updates.push(update);
  }
  return { updates, counts };
}

/**
 * The bulk operations for one plan. Each one is conditional on the store STILL holding the removed slug it was read with, so a repeat, or a
 * seller who chose a theme in the meantime, changes nothing. Only storefront.activeTheme (and the validated themeConfig, when the store had
 * one) is set; updatedAt is not touched, so an open settings tab is not made stale.
 */
export function bulkOperations(updates) {
  return updates.map((update) => {
    const set = { 'storefront.activeTheme': TARGET_THEME_SLUG };
    if (update.themeConfig) set['storefront.themeConfig'] = update.themeConfig;
    return { updateOne: { filter: { _id: update.id, 'storefront.activeTheme': update.from }, update: { $set: set } } };
  });
}

export function addCounts(total, part) {
  for (const key of Object.keys(part)) total[key] = (total[key] ?? 0) + part[key];
  return total;
}

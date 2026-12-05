// Pure planning for scripts/report-reserved-slugs.mjs (Sprint 11, S11-B9a). No database, no env, no output.
// The reserved words are NOT here: the caller passes the list from @markaz/platform-kit/reservation, so there is one list only.
// Tested by apps/seller/backend/test/report-reserved-slugs.test.ts.

/**
 * May the script run against this database? The same guard as the other scripts: only a database whose name contains "throwaway" is allowed by itself.
 * Any other name needs --i-know-this-is-real (the script only reads, and the guard still applies: it prints store addresses).
 */
export function targetDecision(databaseName, { iKnowThisIsReal }) {
  const name = String(databaseName ?? '').toLowerCase();
  if (name.includes('throwaway')) return { ok: true, reason: 'safe-name' };
  if (iKnowThisIsReal) return { ok: true, reason: 'confirmed' };
  return { ok: false, reason: 'needs-throwaway-name-or-flag' };
}

/** The stores whose address is one of the reserved words. Answered by the unique index on slug. */
export const filterFor = (reservedLabels) => ({ slug: { $in: [...reservedLabels] } });

/** Only what the report prints. No owner, no contact, nothing else of the store. */
export const PROJECTION = Object.freeze({ slug: 1, status: 1, isThemeDemo: 1 });

/**
 * One row per store, sorted by slug. A theme demo store is allowed to hold a reserved theme name, so it is marked and not counted as a problem.
 *
 * @param {Array<{ slug?: unknown, status?: unknown, isThemeDemo?: unknown }>} rows
 * @param {(slug: string) => string | undefined} categoryOf  why the word is reserved
 */
export function summarise(rows, categoryOf) {
  const list = rows
    .map((row) => ({
      slug: typeof row.slug === 'string' ? row.slug : '',
      status: typeof row.status === 'string' ? row.status : 'unknown',
      demo: row.isThemeDemo === true,
    }))
    .filter((row) => row.slug !== '' && categoryOf(row.slug) !== undefined)
    .map((row) => ({ ...row, category: categoryOf(row.slug) }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  return { list, affected: list.filter((row) => !row.demo).length, demoStores: list.filter((row) => row.demo).length };
}

/** The report as lines. */
export function reportLines({ list, affected, demoStores }) {
  return [
    'READ ONLY: nothing is written, nothing is renamed.',
    '  stores whose address is a reserved word: ' + affected + ' (theme demo stores with a reserved name, which is allowed: ' + demoStores + ')',
    ...list.map((row) => '    ' + row.slug + '  status ' + row.status + '  reserved as ' + row.category + (row.demo ? '  (theme demo)' : '')),
    ...(affected > 0 ? ['  A shopper cannot open these addresses. Decide per store with its owner; this script changes nothing.'] : []),
  ];
}

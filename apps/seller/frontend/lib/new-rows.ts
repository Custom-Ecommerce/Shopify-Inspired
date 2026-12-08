const MOST = 3;

/**
 * The rows that have just arrived in a list that was already on screen: one to three ids that were not there before, with at most as many pushed off the end.
 * The first load, a new page and a new filter are not arrivals.
 */
export function addedRows(before: readonly string[] | null, after: readonly string[]): string[] {
  if (before === null || before.length === 0) return [];
  const old = new Set(before);
  const added = after.filter((id) => !old.has(id));
  const now = new Set(after);
  const gone = before.filter((id) => !now.has(id)).length;
  return added.length > 0 && added.length <= MOST && gone <= added.length && gone < before.length ? added : [];
}

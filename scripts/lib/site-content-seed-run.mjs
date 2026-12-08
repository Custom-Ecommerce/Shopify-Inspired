// Sprint 15 phase 3: the logic of scripts/seed-site-content.mjs, with the database and the audit write passed in, so a test runs it without either.
// Tested by apps/admin/backend/test/site-content-seed.test.ts.
//
// The seed writes the verified copy of the marketing site (packages/contracts/src/site-content-seed.ts) into the sections that have NOTHING yet. A section that already
// holds anything an admin could have written (a draft, a published copy, or a revision above 0) is never touched, whatever it contains, so running the seed twice, or
// after the owner has edited, changes nothing. Each section the seed makes is published (version 1, no editor) so the admin console shows it as Published and the
// marketing site and the database agree from the first minute.

/** Why a section is left alone, or null when the seed may make it. A document with no content and revision 0 (a write that was put back) counts as empty. */
export function whyNotSeeded(existing) {
  if (existing === null || existing === undefined) return null;
  if (existing.draft !== null && existing.draft !== undefined) return 'has a draft';
  if (existing.published !== null && existing.published !== undefined) return 'is published';
  if (typeof existing.revision === 'number' && existing.revision > 0) return 'was edited (revision ' + existing.revision + ')';
  return null;
}

/**
 * What the seed would do. `existing` is { key: stored document or null }, `sections` is { key: content }. Returns { create: [key], fill: [key], skip: [{ key, reason }] }:
 * create = no document yet, fill = an empty document (revision 0) that is completed, skip = left alone.
 */
export function planSeed(existing, sections) {
  const create = [];
  const fill = [];
  const skip = [];
  for (const key of Object.keys(sections)) {
    const row = existing[key] ?? null;
    const reason = whyNotSeeded(row);
    if (reason !== null) skip.push({ key, reason });
    else if (row === null) create.push(key);
    else fill.push(key);
  }
  return { create, fill, skip };
}

const isDuplicateKey = (err) => typeof err === 'object' && err !== null && err.code === 11000;

/**
 * Runs the plan. `deps` = { sections, validate(key, content) -> string[] problems, load(keys) -> { key: doc|null }, createVersion(doc), deleteVersion(key, version),
 * createSection(doc), fillSection(key, fields) -> boolean, undoSection(key, wasCreated), audit(key, details), now }. With apply false nothing is written and nothing is called
 * but `load`. Returns { plan, written: [key], skipped: [{ key, reason }], failed: [{ key, reason }] }. Never overwrites: createSection fails on a duplicate key and the
 * fill is conditional on revision 0 with no content.
 */
export async function runSeed({ apply, deps }) {
  const keys = Object.keys(deps.sections);
  const problems = [];
  for (const key of keys) for (const message of deps.validate(key, deps.sections[key])) problems.push({ key, reason: message });
  if (problems.length > 0) return { plan: { create: [], fill: [], skip: [] }, written: [], skipped: [], failed: problems, refused: true };

  const existing = await deps.load(keys);
  const plan = planSeed(existing, deps.sections);
  const result = { plan, written: [], skipped: [...plan.skip], failed: [], refused: false };
  if (!apply) return result;

  for (const key of [...plan.create, ...plan.fill]) {
    const content = deps.sections[key];
    const at = deps.now();
    let versionWritten = false;
    try {
      await deps.createVersion({ key, version: 1, content, publishedBy: null, publishedAt: at, restoredFrom: null });
      versionWritten = true;
      if (plan.create.includes(key)) {
        await deps.createSection({ key, draft: content, published: content, revision: 1, publishedVersion: 1, updatedBy: null, publishedBy: null, publishedAt: at });
      } else {
        const filled = await deps.fillSection(key, { draft: content, published: content, revision: 1, publishedVersion: 1, publishedAt: at });
        if (!filled) {
          await deps.deleteVersion(key, 1);
          result.skipped.push({ key, reason: 'changed while the seed ran' });
          continue;
        }
      }
      try {
        await deps.audit(key, { version: 1, source: 'seed' });
      } catch (err) {
        await deps.undoSection(key, plan.create.includes(key)).catch(() => undefined);
        await deps.deleteVersion(key, 1).catch(() => undefined);
        result.failed.push({ key, reason: 'the audit entry could not be written, so the section was not seeded' });
        continue;
      }
      result.written.push(key);
    } catch (err) {
      if (versionWritten) await deps.deleteVersion(key, 1).catch(() => undefined);
      if (isDuplicateKey(err)) result.skipped.push({ key, reason: 'created by someone else while the seed ran' });
      else result.failed.push({ key, reason: err instanceof Error ? err.name : 'error' });
    }
  }
  return result;
}

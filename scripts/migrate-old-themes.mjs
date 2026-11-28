#!/usr/bin/env node
// Sprint 11 S11-B1 (D-127): moves every store whose theme is one of the removed themes to Stiletto. The store keeps its content, products and
// settings; its theme config is kept where each value still passes its rule, and every other value is reset to the Stiletto default.
// The storefront already renders such a store with Stiletto (an unknown theme falls back), so this script only makes the stored value match.
//
//   dry run (default): reads, prints counts, writes nothing
//   --apply            moves the stores
//   --i-know-this-is-real   needed for any database whose name does not contain "throwaway" (also for the dry run)
//
// The theme config rule is resolveThemeConfig from @markaz/contracts, loaded through tsx, so this script is started from the contracts
// package (where tsx is installed). From the repository root, with the seller backend's variables in an env file:
//
//   pnpm --filter @markaz/contracts exec node --env-file=../../apps/seller/backend/.env --import tsx ../../scripts/migrate-old-themes.mjs
//   ... the same line followed by --apply
//   (root script: pnpm migrate:old-themes -- --apply, with SELLER_MONGODB_URI exported in the shell)
//
// It sets storefront.activeTheme (and storefront.themeConfig when the store had one) and nothing else, never touches updatedAt, never
// deletes, prints counts only (never a URI, a slug of a store or an id), and is safe to run twice: each write is conditional on the store
// still holding the removed theme it was read with.
// Reads SELLER_MONGODB_URI, or MONGODB_URI when that is not set.
import mongoose from 'mongoose';
import { resolveThemeConfig } from '../packages/contracts/src/theme-config.ts';
import { BATCH_SIZE, PENDING_FILTER, PROJECTION, REMOVED_THEME_SLUGS, TARGET_THEME_SLUG, addCounts, bulkOperations, planThemeMoves, targetDecision } from './lib/migrate-old-themes-plan.mjs';

const args = new Set(process.argv.slice(2));
const apply = args.has('--apply');
const iKnowThisIsReal = args.has('--i-know-this-is-real');

function fail(message) {
  console.error(message + ' Nothing was written.');
  process.exitCode = 1;
}

function databaseNameOf(uri) {
  // A regex, not new URL(): a replica-set URI lists several hosts, which URL() rejects.
  const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri);
  if (!match) return '';
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

async function main() {
  const uri = ((process.env.SELLER_MONGODB_URI ?? '') || (process.env.MONGODB_URI ?? '')).trim();
  if (uri === '') return fail('SELLER_MONGODB_URI (or MONGODB_URI) is not set.');

  const decision = targetDecision(databaseNameOf(uri), { apply, iKnowThisIsReal });
  if (!decision.ok) return fail('The database name does not contain "throwaway". Add --i-know-this-is-real to run on it.');

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const stores = mongoose.connection.collection('stores');
    const total = {};
    let written = 0;
    let batch = [];

    const flush = async () => {
      if (batch.length === 0) return;
      const plan = planThemeMoves(batch, resolveThemeConfig);
      addCounts(total, plan.counts);
      if (apply && plan.updates.length > 0) {
        const result = await stores.bulkWrite(bulkOperations(plan.updates), { ordered: false });
        written += result.modifiedCount ?? 0;
      }
      batch = [];
    };

    // Only the stores still to move. A repeat of --apply finds none.
    const cursor = stores.find(PENDING_FILTER, { projection: PROJECTION });
    for await (const row of cursor) {
      batch.push(row);
      if (batch.length >= BATCH_SIZE) await flush();
    }
    await flush();

    const left = apply ? await stores.countDocuments(PENDING_FILTER) : null;
    console.log((apply ? 'APPLY' : 'DRY RUN') + ' (writes nothing unless --apply)');
    console.log('  stores on a removed theme: ' + (total.toMove ?? 0) + ' (theme demo stores among them: ' + (total.demoStores ?? 0) + ')');
    for (const slug of REMOVED_THEME_SLUGS) console.log('    from ' + slug + ': ' + (total['from_' + slug] ?? 0));
    console.log('  theme config kept as it was: ' + (total.configKept ?? 0) + ', cleaned (a value reset to the default): ' + (total.configCleaned ?? 0) + ', none stored: ' + (total.noConfig ?? 0));
    if (apply) {
      console.log('  moved to ' + TARGET_THEME_SLUG + ': ' + written);
      console.log('  still on a removed theme: ' + left);
    } else {
      console.log('  would move to ' + TARGET_THEME_SLUG + ': ' + (total.toMove ?? 0));
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('migrate-old-themes failed: ' + (err instanceof Error ? err.name : 'error'));
  process.exitCode = 1;
});

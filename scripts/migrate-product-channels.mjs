#!/usr/bin/env node
// Sprint 10 (EP-34.US01.T01, D-121): sets channels: 'online' on every product saved before Sprint 10 (the field missing or null). The
// storefront already treats such a product as online, so nothing a shopper sees changes; the stored value is made explicit.
//
//   dry run (default): reads, prints counts, writes nothing
//   --apply            writes
//   --i-know-this-is-real   needed for any database whose name does not contain "throwaway" (also for the dry run)
//
// From the repository root, with SELLER_MONGODB_URI exported in the shell (or an env file, as for the other migrations):
//
//   pnpm migrate:product-channels
//   pnpm migrate:product-channels -- --apply
//
// It sets channels and nothing else, never touches updatedAt, never deletes, prints counts only (never a URI, a slug or an id), and is safe
// to run twice: the write is conditional on the field still being empty. Reads SELLER_MONGODB_URI, or MONGODB_URI when that is not set.
import mongoose from 'mongoose';
import { PENDING_FILTER, summaryLines, targetDecision, updateOperation } from './lib/migrate-product-channels-plan.mjs';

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
    const products = mongoose.connection.collection('products');
    const pending = await products.countDocuments(PENDING_FILTER);
    const inTrash = await products.countDocuments({ ...PENDING_FILTER, deletedAt: { $ne: null } });
    let written = 0;
    let left = null;
    if (apply) {
      const { filter, update } = updateOperation();
      const result = await products.updateMany(filter, update);
      written = result.modifiedCount ?? 0;
      left = await products.countDocuments(PENDING_FILTER);
    }
    for (const line of summaryLines({ apply, pending, inTrash, written, left })) console.log(line);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('migrate-product-channels failed: ' + (err instanceof Error ? err.name : 'error'));
  process.exitCode = 1;
});

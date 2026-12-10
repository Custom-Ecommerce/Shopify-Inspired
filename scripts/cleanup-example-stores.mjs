// Sprint 15 phase 5D: removes the example stores that scripts/seed-example-stores.mjs made, and nothing else.
//
// A dry run by default: it lists what it would delete, per collection. Add --apply to delete. The same guard as the seed: only a database whose name
// contains "throwaway", never a hosted cluster. What is removed is found from the database by the example accounts' e-mail addresses and the stores
// they own, so it also works without the manifest:
//   - every document of every collection whose `store` is one of those stores, and the stores themselves;
//   - every document whose `seller`, `owner` or `user` is one of those accounts (subscription, payments, sessions), the admin side's seller mirror
//     (`sellers`, by sellerId), and the accounts.
// The audit log is not touched: it is the record of what was done.
// Run from the repo root:
//
//   pnpm --filter @markaz/seller-backend exec node --env-file="$PWD/verify/env.txt" "$PWD/scripts/cleanup-example-stores.mjs" [--apply]
//
// Local picture files (--media=local) are not touched here; delete the media folder named in the manifest by hand if wanted.
import { createRequire } from 'node:module';

import { ACCOUNTS } from './lib/example-stores-catalogue.mjs';
import { REFUSAL_MESSAGES, databaseNameOf, targetDecision } from './lib/example-stores-plan.mjs';

const uri = (process.env.SELLER_MONGODB_URI ?? '').trim();
const decision = targetDecision(uri);
if (!decision.ok) {
  console.error(REFUSAL_MESSAGES[decision.reason]);
  process.exit(1);
}
const apply = process.argv.includes('--apply');
const unknown = process.argv.slice(2).filter((arg) => arg !== '--apply' && arg !== '--dry-run');
if (unknown.length > 0) {
  console.error('cleanup-example-stores: unknown argument ' + unknown.join(' '));
  process.exit(2);
}

const requireSeller = createRequire(new URL('../apps/seller/backend/package.json', import.meta.url));
const mongoose = requireSeller('mongoose');

async function main() {
  await mongoose.connect(uri, { bufferCommands: false });
  const db = mongoose.connection.db;
  const users = await db.collection('users').find({ email: { $in: ACCOUNTS.map((row) => row.email) } }, { projection: { _id: 1, email: 1 } }).toArray();
  const userIds = users.map((row) => row._id);
  const stores = userIds.length === 0 ? [] : await db.collection('stores').find({ owner: { $in: userIds } }, { projection: { _id: 1, slug: 1 } }).toArray();
  const storeIds = stores.map((row) => row._id);
  console.log((apply ? 'APPLY' : 'DRY RUN') + ' against database "' + databaseNameOf(uri) + '"');
  console.log('accounts: ' + (users.map((row) => row.email).join(', ') || 'none'));
  console.log('stores: ' + (stores.map((row) => row.slug).join(', ') || 'none'));
  if (userIds.length === 0 && storeIds.length === 0) {
    console.log('Nothing to remove.');
    return;
  }

  let total = 0;
  const collections = (await db.listCollections({}, { nameOnly: true }).toArray()).map((row) => row.name).filter((name) => !name.startsWith('system.')).sort();
  for (const name of collections) {
    const filters = [];
    if (storeIds.length > 0) filters.push({ store: { $in: storeIds } }, { store: { $in: storeIds.map(String) } });
    if (userIds.length > 0) {
      filters.push({ seller: { $in: userIds } }, { owner: { $in: userIds } }, { user: { $in: userIds } });
      // The admin side's mirror of a seller account keys it by sellerId.
      if (name === 'sellers') filters.push({ sellerId: { $in: userIds } }, { sellerId: { $in: userIds.map(String) } });
    }
    // The audit log (audit-log) is left as it is on purpose: it is the record of what was done, and its entries only name ids.
    if (name === 'audit-log') continue;
    if (name === 'stores') filters.push({ _id: { $in: storeIds } });
    if (name === 'users') filters.push({ _id: { $in: userIds } });
    const filter = { $or: filters };
    const count = await db.collection(name).countDocuments(filter);
    if (count === 0) continue;
    total += count;
    if (apply) await db.collection(name).deleteMany(filter);
    console.log('  ' + name + ': ' + count + (apply ? ' deleted' : ' would be deleted'));
  }
  console.log((apply ? 'Deleted ' : 'Would delete ') + total + ' documents.' + (apply ? '' : ' Run again with --apply to delete them.'));
}

main().then(
  async () => {
    await mongoose.disconnect();
    process.exit(0);
  },
  async (err) => {
    console.error('cleanup failed:', err?.message ?? err);
    await mongoose.disconnect().catch(() => undefined);
    process.exit(1);
  },
);

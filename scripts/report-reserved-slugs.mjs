#!/usr/bin/env node
// Sprint 11 S11-B9a: lists the stores whose address (slug) is a reserved word (a theme name such as noor, or shop, admin ...). Such a store cannot be
// opened: the storefront answers the word itself. New stores are refused such a slug since this batch; this finds the ones created earlier.
//
// It ONLY READS. There is no --apply: nothing is renamed or changed (owner decision, 2026-11-30).
//   --i-know-this-is-real   needed for any database whose name does not contain "throwaway"
//
// The reserved words come from @markaz/platform-kit/reservation (TypeScript, loaded through tsx), so the script is started from the contracts package,
// where tsx is installed. From the repository root, with SELLER_MONGODB_URI exported in the shell:
//
//   pnpm report:reserved-slugs
//
// Prints store addresses, their status and why the word is reserved. Never prints a connection string, an id, an owner or any contact detail.
// Reads SELLER_MONGODB_URI, or MONGODB_URI when that is not set.
import mongoose from 'mongoose';
import * as reservationNs from '../packages/platform-kit/src/reservation/index.ts';
import { PROJECTION, filterFor, reportLines, summarise, targetDecision } from './lib/report-reserved-slugs-plan.mjs';

const reservation = reservationNs.default ?? reservationNs;
const iKnowThisIsReal = process.argv.includes('--i-know-this-is-real');

function fail(message) {
  console.error(message + ' Nothing was read or written.');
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
  if (!targetDecision(databaseNameOf(uri), { iKnowThisIsReal }).ok) return fail('The database name does not contain "throwaway". Add --i-know-this-is-real to run on it.');

  // No index and no collection may be built by connecting.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, autoIndex: false, autoCreate: false });
  try {
    const rows = await mongoose.connection.collection('stores').find(filterFor(reservation.RESERVED_SUBDOMAINS), { projection: PROJECTION }).toArray();
    const categories = new Map(reservation.RESERVED_LABEL_ENTRIES.map((entry) => [entry.label, entry.category]));
    for (const line of reportLines(summarise(rows, (slug) => categories.get(slug)))) console.log(line);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('report-reserved-slugs failed: ' + (err instanceof Error ? err.name : 'error'));
  process.exitCode = 1;
});

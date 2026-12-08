#!/usr/bin/env node
// Sprint 15 phase 3: writes the marketing site's verified copy into the database as "Site content" sections, so the admin console starts with what the site says today.
//
//   dry run (default): reads, prints what it would create and what it would leave alone, writes nothing
//   --apply            creates the sections that have nothing yet (each published as version 1)
//   --i-know-this-is-real   needed for any database whose name does not contain "throwaway" (also for the dry run)
//
// It never overwrites: a section that already has a draft, a published copy or any edit is left exactly as it is, so a second run (or a run after the owner has edited)
// changes nothing. It does not seed what has no verified value yet: the logo, the support email and the WhatsApp number, testimonials, integrations, the legal documents
// and the theme pictures stay empty for the owner to fill in the admin console. Every section is checked with the publish rules first; if one fails nothing is written.
// Run ensure-indexes first (the section key is unique). Prints section names and counts only, never a URI or a value. Reads SELLER_MONGODB_URI, or MONGODB_URI.
//
//   pnpm --filter @markaz/contracts exec node --env-file=../../apps/seller/backend/.env --import tsx ../../scripts/seed-site-content.mjs
//   ... the same line followed by --apply          (root script: pnpm seed:site-content -- --apply, with SELLER_MONGODB_URI exported in the shell)
import mongoose from 'mongoose';
// MUST stay above the db-schemas import (see ensure-indexes.mjs): a dry run creates no collection or index.
import { NO_AUTO_CONNECT_OPTIONS } from './lib/mongoose-no-auto.mjs';
// Loaded for its side effect (it registers the models); the models are read back by name, because a named import from this CommonJS index is not visible to Node.
import '../packages/db-schemas/src/index.ts';
import { writeAuditLog } from '../packages/auth/src/services/audit.ts';
import { buildSeedSections } from '../packages/contracts/src/site-content-seed.ts';
import { parseSiteContent, publishIssues } from '../packages/contracts/src/site-content.ts';
import { listGalleryThemes } from '../packages/platform-kit/src/themes/manifest.ts';
import { targetDecision } from './lib/ensure-indexes-plan.mjs';
import { runSeed } from './lib/site-content-seed-run.mjs';

const SiteContent = mongoose.model('SiteContent');
const SiteContentVersion = mongoose.model('SiteContentVersion');

const args = new Set(process.argv.slice(2));
const apply = args.has('--apply');
const iKnowThisIsReal = args.has('--i-know-this-is-real');

function fail(message) {
  console.error(message + ' Nothing was written.');
  process.exitCode = 1;
}

function databaseNameOf(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri);
  if (!match) return '';
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

const themeSlugs = listGalleryThemes()
  .filter((entry) => entry.status !== 'coming_soon')
  .map((entry) => entry.slug);

async function main() {
  const uri = ((process.env.SELLER_MONGODB_URI ?? '') || (process.env.MONGODB_URI ?? '')).trim();
  if (uri === '') return fail('SELLER_MONGODB_URI (or MONGODB_URI) is not set.');
  const decision = targetDecision(databaseNameOf(uri), { apply, iKnowThisIsReal });
  if (!decision.ok) return fail('The database name does not contain "throwaway". Add --i-know-this-is-real to run on it.');

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, ...NO_AUTO_CONNECT_OPTIONS });
  try {
    const sections = buildSeedSections({ themeSlugs });
    const result = await runSeed({
      apply,
      deps: {
        sections,
        now: () => new Date(),
        validate: (key, content) => {
          const parsed = parseSiteContent(key, content);
          if (!parsed.ok) return parsed.issues.map((issue) => issue.path + ': ' + issue.message);
          return publishIssues(key, parsed.content, { imageHosts: ['res.cloudinary.com'], themeSlugs }).map((issue) => issue.path + ': ' + issue.message);
        },
        load: async (keys) => {
          const rows = await SiteContent.find({ key: { $in: keys } }).lean();
          return Object.fromEntries(keys.map((key) => [key, rows.find((row) => row.key === key) ?? null]));
        },
        createVersion: (doc) => SiteContentVersion.create(doc),
        deleteVersion: (key, version) => SiteContentVersion.deleteOne({ key, version }),
        createSection: (doc) => SiteContent.create(doc),
        fillSection: async (key, fields) => {
          const done = await SiteContent.updateOne({ key, revision: 0, draft: null, published: null }, { $set: fields });
          return done.matchedCount === 1;
        },
        undoSection: async (key, wasCreated) => {
          if (wasCreated) await SiteContent.deleteOne({ key, revision: 1, updatedBy: null });
          else await SiteContent.updateOne({ key, revision: 1 }, { $set: { draft: null, published: null, revision: 0, publishedVersion: 0, publishedAt: null } });
        },
        audit: (key, details) => writeAuditLog('site_content.seed', 'siteContent', key, 'seed-script', details),
      },
    });

    console.log((apply ? 'APPLY' : 'DRY RUN') + ' (writes nothing unless --apply)');
    if (result.refused) {
      for (const entry of result.failed) console.error('  REFUSED ' + entry.key + ': ' + entry.reason);
      console.error('  The seed content does not pass the publish rules, so nothing was written.');
      process.exitCode = 1;
      return;
    }
    for (const key of result.plan.create) console.log('  ' + (apply ? 'created ' : 'would create ') + key);
    for (const key of result.plan.fill) console.log('  ' + (apply ? 'completed ' : 'would complete ') + key + ' (an empty section)');
    for (const entry of result.skipped) console.log('  left alone ' + entry.key + ': ' + entry.reason);
    for (const entry of result.failed) console.error('  FAILED ' + entry.key + ': ' + entry.reason);
    console.log('  sections: ' + result.plan.create.length + ' to create, ' + result.plan.fill.length + ' to complete, ' + result.skipped.length + ' left alone' + (apply ? ', ' + result.written.length + ' written, ' + result.failed.length + ' failed' : ''));
    if (result.failed.length > 0) process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error('seed-site-content failed: ' + (err instanceof Error ? err.name : 'error'));
  process.exitCode = 1;
});

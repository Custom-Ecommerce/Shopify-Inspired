// Sprint 15 phase 1: the banned-claims guard. A feature the product does not have is not mentioned as available, on the marketing site, in the seller portal, in
// the admin console, or in the messages the backends send. This script reads every string the user can see (string literals, template pieces and JSX text of the
// source; comments are NOT read, so a comment may explain why a claim was removed) and fails when one of them states something the product does not do:
//
//   wallet-names      JazzCash / EasyPaisa. There is no wallet checkout. They are TRUE only where a seller or an admin RECORDS how money moved (payout method,
//                     subscription payment, refund method, counter payment): those files are in the allow-list, never the marketing site.
//   courier-names     TCS, Leopards, Trax, PostEx, BlueEx, M&P, Call Courier. There is no courier integration. True only as a name a seller picks to note on an order.
//   auto-whatsapp     "automatic WhatsApp", "WhatsApp verification / verified / order checks", "auto-confirm". WhatsApp is a wa.me link a person sends by hand (D-091).
//   courier-booking   "courier booking", "book shipments". There is no booking.
//   payment-gateway   "payment gateway", "local payments". There is no JazzCash / EasyPaisa / bank gateway. Card payment through Stripe is real but conditional (platform switch + Stripe settings + the store's card setting), so it is described precisely, never as a local gateway.
//   social-proof      "trusted by", "10,000+ sellers", "join 500 brands": no counter or proof is shown unless it comes from real data.
//   placeholder-copy  lorem ipsum, John Doe, Jane Doe.
//   fake-trend        a whole text that is just "+12%" or "-2% vs last month": a trend chip typed by hand instead of computed.
//   card-wording      (marketing files only) "by card", "card payment(s)", "card checkout", "Stripe". Card checkout is real but depends on the platform's switch, so the marketing site
//                     never types it: apps/storefront/lib/marketing-payments.ts is the one place that writes it, and only while the switch is on.
//
//   node scripts/check-claims.mjs            exits 1 and lists every banned claim that is not allow-listed (and every allow-list entry that no longer matches anything)
//   node scripts/check-claims.mjs --list     also prints what the allow-list let through
// scripts/claims-allowlist.json holds the allowed places, each with the reason it is true there.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(repo, 'apps/seller/frontend/package.json'));
const ts = require('typescript');

/** Where the user-visible strings live. Seller STOREFRONTS are the sellers' own and are not in scope, but nothing in them uses these words anyway. */
export const SCAN_ROOTS = [
  'apps/storefront/app',
  'apps/storefront/components',
  'apps/storefront/content',
  'apps/storefront/lib',
  'apps/seller/frontend/app',
  'apps/seller/frontend/components',
  'apps/seller/frontend/lib',
  'apps/admin/frontend/app',
  'apps/admin/frontend/components',
  'apps/admin/frontend/lib',
  'apps/seller/backend/src',
  'apps/admin/backend/src',
  'packages/notifications/src',
  'scripts/lib',
];
const SKIP_DIRS = new Set(['node_modules', '.next', 'test', 'tests', '__tests__', 'REDESIGNSCRIPTS']);
const EXTENSIONS = new Set(['.ts', '.tsx', '.mjs', '.js', '.jsx']);

export const RULES = [
  { id: 'wallet-names', pattern: /\b(jazz\s?cash|easy\s?paisa)\b/i, why: 'there is no JazzCash or EasyPaisa checkout' },
  { id: 'courier-names', pattern: /\b(tcs|leopards|trax|postex|blue\s?ex|call\s?courier)\b|(^|[^A-Za-z0-9])M&P(?![A-Za-z0-9])/i, why: 'there is no courier integration or booking' },
  { id: 'auto-whatsapp', pattern: /automatic(ally)?[^.]{0,60}whatsapp|whatsapp[^.]{0,40}automatic|whatsapp\s+(verification|verified|order\s+checks?|checks?)\b|auto[-\s]?confirm/i, why: 'WhatsApp is a link a person sends by hand, never automatic' },
  { id: 'courier-booking', pattern: /courier\s+booking|\bbook(ing)?\s+(a\s+|your\s+)?(domestic\s+)?(shipments?|couriers?|parcels?)\b/i, why: 'there is no courier booking' },
  { id: 'payment-gateway', pattern: /payment\s+gateways?|local\s+payments?\b/i, why: 'there is no payment gateway for local payments' },
  { id: 'social-proof', pattern: /trusted\s+by\b|\bjoin(ed)?\s+(over\s+|more\s+than\s+)?\d|\b\d[\d,]*\+\s*(happy\s+)?(sellers|merchants|brands|stores|customers)\b/i, why: 'no counter or proof may be typed by hand' },
  { id: 'placeholder-copy', pattern: /lorem\s+ipsum|\bjohn\s+doe\b|\bjane\s+doe\b/i, why: 'placeholder text' },
  {
    id: 'card-wording',
    scope: /^apps\/storefront\/(app\/\(marketing\)|components\/marketing|content\/marketing)\//,
    pattern: /\b(by|with|pay(ing)?)\s+(a\s+)?(credit\s+|debit\s+)?cards?\b|\bcards?\s+(payments?|checkout)\b|\b(credit|debit)\s+cards?\b|\bstripe\b/i,
    why: 'card payment depends on the platform switch: marketing copy gets it only from lib/marketing-payments.ts, never typed by hand',
  },
  { id: 'fake-trend', pattern: /^\s*[+−-]\s?\d+(\.\d+)?%(\s+(vs|from)\b.*)?\s*$/i, why: 'a trend chip typed by hand instead of computed from real data' },
];

/** The user-visible text pieces of one source file: string literals, template pieces and JSX text, each with its line. Comments are not nodes, so they are not read. */
function textPieces(relPath, source) {
  const kind = relPath.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(relPath, source, ts.ScriptTarget.Latest, true, kind);
  const pieces = [];
  const visit = (node) => {
    const k = node.kind;
    if (k === ts.SyntaxKind.StringLiteral || k === ts.SyntaxKind.NoSubstitutionTemplateLiteral || k === ts.SyntaxKind.TemplateHead || k === ts.SyntaxKind.TemplateMiddle || k === ts.SyntaxKind.TemplateTail) {
      pieces.push({ text: node.text, line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1 });
    } else if (k === ts.SyntaxKind.JsxText) {
      const text = node.text.replace(/\s+/g, ' ').trim();
      if (text) pieces.push({ text, line: file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1 });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return pieces;
}

/** Every banned claim in one source file: [{ file, line, rule, text }]. */
export function scanSource(relPath, source) {
  const findings = [];
  for (const piece of textPieces(relPath, source)) {
    for (const rule of RULES) {
      if (rule.scope && !rule.scope.test(relPath)) continue;
      if (rule.pattern.test(piece.text)) findings.push({ file: relPath, line: piece.line, rule: rule.id, text: piece.text.replace(/\s+/g, ' ').slice(0, 110) });
    }
  }
  return findings;
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(full, out);
    } else if (EXTENSIONS.has(path.extname(entry.name)) && !/\.(test|spec)\./.test(entry.name)) out.push(full);
  }
  return out;
}

export function loadAllowlist(file = path.join(repo, 'scripts/claims-allowlist.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8')).entries;
}

/** Scans the repository. `allow` is the allow-list entries: { file, rules[], reason }. */
export function scanRepo({ root = repo, allow = loadAllowlist(), roots = SCAN_ROOTS } = {}) {
  const all = [];
  let files = 0;
  for (const dir of roots) {
    for (const file of walk(path.join(root, dir))) {
      files++;
      const rel = path.relative(root, file).split(path.sep).join('/');
      all.push(...scanSource(rel, fs.readFileSync(file, 'utf8')));
    }
  }
  const allowed = (finding) => allow.some((entry) => entry.file === finding.file && entry.rules.includes(finding.rule));
  const unallowed = all.filter((finding) => !allowed(finding));
  const passed = all.filter(allowed);
  // An allow-list entry that lets nothing through is stale (the text it excused is gone) and must be removed, so the list never grows into a blanket.
  const stale = [];
  for (const entry of allow) for (const rule of entry.rules) if (!all.some((finding) => finding.file === entry.file && finding.rule === rule)) stale.push(entry.file + ' (' + rule + ')');
  const missingReason = allow.filter((entry) => typeof entry.reason !== 'string' || entry.reason.trim().length < 20).map((entry) => entry.file);
  return { files, findings: all, unallowed, passed, stale, missingReason };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = scanRepo();
  const why = Object.fromEntries(RULES.map((rule) => [rule.id, rule.why]));
  if (process.argv.includes('--list')) for (const f of result.passed) console.log('allowed  ' + f.file + ':' + f.line + '  [' + f.rule + ']  ' + f.text);
  for (const f of result.unallowed) console.log('BANNED   ' + f.file + ':' + f.line + '  [' + f.rule + '] ' + why[f.rule] + '\n           "' + f.text + '"');
  for (const s of result.stale) console.log('STALE    allow-list entry matches nothing: ' + s);
  for (const f of result.missingReason) console.log('NO REASON allow-list entry has no real reason: ' + f);
  const bad = result.unallowed.length + result.stale.length + result.missingReason.length;
  console.log(bad === 0 ? `check:claims OK: ${result.files} files, ${result.passed.length} allowed mentions, no banned claim` : `check:claims FAILED: ${bad} problem(s)`);
  process.exit(bad === 0 ? 0 : 1);
}

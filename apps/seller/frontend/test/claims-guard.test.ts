import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

// Sprint 15 phase 1: nothing fake, anywhere. The banned-claims guard is scripts/check-claims.mjs (also `pnpm check:claims`, run in CI): no marketing page, portal screen,
// console screen or backend message may say the product does something it does not (JazzCash or EasyPaisa checkout, courier booking, automatic WhatsApp, "trusted by N").
const guardUrl = pathToFileURL(path.resolve(process.cwd(), "..", "..", "..", "scripts", "check-claims.mjs")).href;
type Finding = { file: string; line: number; rule: string; text: string };
type Guard = {
  scanSource: (relPath: string, source: string) => Finding[];
  scanRepo: (options?: { allow?: unknown[] }) => { files: number; unallowed: Finding[]; passed: Finding[]; stale: string[]; missingReason: string[] };
  loadAllowlist: () => Array<{ file: string; rules: string[]; reason: string }>;
};
const load = async () => (await import(guardUrl)) as Guard;
const rules = (guard: Guard, source: string, file = "apps/storefront/content/marketing/x.ts") => guard.scanSource(file, source).map((f) => f.rule);

test("the repository holds no banned claim: every mention is allow-listed with a reason, and no allow-list entry is stale", async () => {
  const guard = await load();
  const result = guard.scanRepo();
  assert.ok(result.files > 500, "the guard really scanned the source: " + result.files);
  assert.deepEqual(result.unallowed.map((f) => `${f.file}:${f.line} [${f.rule}] ${f.text}`), []);
  assert.deepEqual(result.stale, []);
  assert.deepEqual(result.missingReason, []);
});

test("the allow-list never excuses a marketing file, and every entry says why the mention is true", async () => {
  const guard = await load();
  const allow = guard.loadAllowlist();
  assert.ok(allow.length > 0);
  for (const entry of allow) {
    assert.ok(!entry.file.startsWith("apps/storefront/"), entry.file + " is a marketing file: the marketing site claims no wallet, courier or automatic WhatsApp");
    assert.ok(entry.reason.length >= 20, entry.file);
  }
});

test("the guard fails on each false claim the marketing site used to make", async () => {
  const guard = await load();
  assert.deepEqual(rules(guard, 'export const a = "Accept JazzCash and EasyPaisa alongside Cash on Delivery";'), ["wallet-names"]);
  assert.deepEqual(rules(guard, 'export const a = "Book shipments with TCS, Leopards and Trax from your order screen";').sort(), ["courier-booking", "courier-names"]);
  assert.ok(rules(guard, 'export const a = "Send an automatic WhatsApp message after checkout";').includes("auto-whatsapp"));
  assert.ok(rules(guard, 'export const a = "COD with WhatsApp verification";').includes("auto-whatsapp"));
  assert.ok(rules(guard, 'export const a = "Cash on Delivery with WhatsApp order checks";').includes("auto-whatsapp"));
  assert.ok(rules(guard, 'export const a = { name: "CallCourier" };').includes("courier-names"));
  assert.ok(rules(guard, 'export const a = "Local payment gateways";').includes("payment-gateway"));
  assert.ok(rules(guard, 'export const a = "Trusted by 2,000 sellers";').includes("social-proof"));
  assert.ok(rules(guard, 'export const a = "Join 500 brands";').includes("social-proof"));
  assert.ok(rules(guard, 'export const a = "Lorem ipsum dolor";').includes("placeholder-copy"));
  assert.ok(rules(guard, 'export const a = "John Doe";').includes("placeholder-copy"));
});

test("card wording typed by hand in a marketing file fails; the same words are fine elsewhere", async () => {
  const guard = await load();
  assert.ok(rules(guard, 'export const a = "Shoppers can pay by card where your store offers it";').includes("card-wording"));
  assert.ok(rules(guard, 'export const a = "Card payments are built in";').includes("card-wording"));
  assert.ok(rules(guard, 'export const a = "Secure checkout with Stripe";', "apps/storefront/components/marketing/x.tsx").includes("card-wording"));
  assert.ok(rules(guard, 'export const A = () => <p>Pay by card</p>;', "apps/storefront/app/(marketing)/pricing/page.tsx").includes("card-wording"));
  // Sprint 15 phase 3: the verified copy bundled with the code is marketing text too; a card sentence typed in it fails, so the seed can never claim card payment by itself.
  assert.ok(rules(guard, 'export const a = "Shoppers pay by card";', "packages/contracts/src/site-content-seed.ts").includes("card-wording"));
  assert.ok(rules(guard, 'export const a = "Coming soon";', "packages/contracts/src/site-content-seed.ts").includes("coming-soon"));
  // The one helper that writes it, the seller portal and the checkout are not marketing files.
  assert.deepEqual(rules(guard, 'export const a = "or by card where your store offers it";', "apps/storefront/lib/marketing-payments.ts"), []);
  assert.deepEqual(rules(guard, 'export const a = "Card payments are on";', "apps/seller/frontend/components/dashboard/settings/PaymentsTab.tsx"), []);
  // Cash on Delivery wording is not card wording.
  assert.deepEqual(rules(guard, 'export const a = "Shoppers can order and pay cash on delivery.";'), []);
});

test("the guard fails on a trend chip typed by hand, in JSX text and in a prop", async () => {
  const guard = await load();
  assert.deepEqual(rules(guard, 'export const A = () => <span>+12%</span>;', "apps/seller/frontend/app/x.tsx"), ["fake-trend"]);
  assert.deepEqual(rules(guard, 'export const A = () => <T delta={{ value: "-2% vs last month" }} />;', "apps/seller/frontend/app/x.tsx"), ["fake-trend"]);
  assert.deepEqual(rules(guard, 'export const A = () => <span>{`${n}% done`}</span>;', "apps/seller/frontend/app/x.tsx"), []);
});

test("true wording passes, and a comment may explain a removed claim", async () => {
  const guard = await load();
  assert.deepEqual(rules(guard, 'export const a = "Markazify prepares a WhatsApp message in English and Urdu. You send it yourself.";'), []);
  assert.deepEqual(rules(guard, '// JazzCash and EasyPaisa checkout was removed: there is no gateway\n/* TCS booking, automatic WhatsApp */\nexport const a = "Cash on Delivery";'), []);
});

test("a hit is reported with its file, line and rule", async () => {
  const guard = await load();
  const [finding] = guard.scanSource("apps/storefront/app/(marketing)/x.tsx", 'const ok = 1;\nexport const a = "JazzCash";');
  assert.deepEqual([finding?.file, finding?.line, finding?.rule], ["apps/storefront/app/(marketing)/x.tsx", 2, "wallet-names"]);
});

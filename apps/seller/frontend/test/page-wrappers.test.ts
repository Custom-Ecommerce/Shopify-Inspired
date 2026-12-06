import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

// Sprint 15a (round 2): no dashboard page (seller portal or admin console) sets its own container, centring, max width, padding or margin on its outermost
// element: the PageContainer owns them. The guard is scripts/check-page-wrappers.mjs (also `pnpm check:page-wrappers`, run in CI).
const guardUrl = pathToFileURL(path.resolve(process.cwd(), "..", "..", "..", "scripts", "check-page-wrappers.mjs")).href;
type Guard = {
  checkAll: () => { violations: Array<{ file: string; line: number; root: string; reason: string }>; pages: Array<{ file: string; exempt?: boolean }> };
  checkSource: (source: string) => Array<{ reason: string }>;
  forbiddenReason: (token: string) => string | null;
};

test("every page of the portal and the console renders inside the PageContainer only", async () => {
  const guard = (await import(guardUrl)) as Guard;
  const { violations, pages } = guard.checkAll();
  assert.ok(pages.length >= 60, "the guard really scanned the pages: " + pages.length);
  assert.deepEqual(violations.map((v) => `${v.file}:${v.line} ${v.root} ${v.reason}`), []);
  assert.deepEqual(pages.filter((page) => page.exempt).map((page) => page.file), ["apps/seller/frontend/app/(dashboard)/s/[storeId]/pos/page.tsx"], "the POS counter (bleed) is the one exception");
});

test("the guard really fails on an outermost wrapper that sets its own layout", async () => {
  const guard = (await import(guardUrl)) as Guard;
  const bad = guard.checkSource('export default function P(){ return <div className="mx-auto max-w-3xl p-6">x</div>; }').map((v) => v.reason);
  assert.deepEqual(bad, ["centring (mx-auto)", "max-width (max-w-3xl)", "padding/margin (p-6)"]);
  assert.equal(guard.checkSource('export default function P(){ return <div className="flex min-w-0 flex-col gap-6">x</div>; }').length, 0);
  // A responsive or state prefix does not hide it; inner elements are not the page's wrapper.
  assert.equal(guard.forbiddenReason("lg:px-8"), "padding/margin (px-8)");
  assert.equal(guard.forbiddenReason("-mt-2"), "padding/margin (-mt-2)");
  assert.equal(guard.forbiddenReason("min-w-0"), null);
  assert.equal(guard.checkSource('export default function P(){ return <div className="flex flex-col gap-6"><section className="p-6">x</section></div>; }').length, 0);
});

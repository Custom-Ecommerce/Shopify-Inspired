/*
 * S11-B9d1: the banner copy never makes a page wait and never drops a copy it has. Pure: a fake clock and loader.
 * From packages/storefront-data run:  npx tsx test/platform-banner-cache.check.ts  (or: pnpm test)
 */
import assert from "node:assert/strict";
import { createStaleCache } from "../src/platform-banner-cache";

const checks: Array<[string, () => Promise<void>]> = [];
const check = (name: string, run: () => Promise<void>): void => {
  checks.push([name, run]);
};
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

function setup(coldWaitMs = 20) {
  let time = 0;
  let next: () => Promise<string | null> = async () => "A";
  let loads = 0;
  const background: Array<() => Promise<void>> = [];
  const get = createStaleCache<string>({
    load: () => {
      loads += 1;
      return next();
    },
    ttlMs: 60_000,
    coldWaitMs,
    maxStaleMs: 3_600_000,
    now: () => time,
    inBackground: (work) => background.push(work),
  });
  return {
    get,
    at: (ms: number) => (time = ms),
    answer: (fn: () => Promise<string | null>) => (next = fn),
    loads: () => loads,
    drain: async () => {
      await Promise.all(background.splice(0).map((work) => work()));
      await tick();
    },
  };
}

check("a quick answer is used at once, then kept for a minute without asking again", async () => {
  const s = setup();
  assert.equal(await s.get("x"), "A");
  s.at(59_000);
  assert.equal(await s.get("x"), "A");
  assert.equal(s.loads(), 1);
});

check("a stale copy is answered at once and refreshed behind the page", async () => {
  const s = setup();
  await s.get("x");
  s.at(61_000);
  s.answer(async () => "B");
  assert.equal(await s.get("x"), "A", "the old copy, without waiting");
  await s.drain();
  assert.equal(await s.get("x"), "B");
});

check("a failed or hanging refresh never drops the copy", async () => {
  const s = setup();
  await s.get("x");
  s.at(61_000);
  s.answer(async () => {
    throw new Error("down");
  });
  assert.equal(await s.get("x"), "A");
  await s.drain();
  s.at(200_000);
  assert.equal(await s.get("x"), "A");
  s.answer(() => new Promise(() => undefined));
  s.at(400_000);
  assert.equal(await s.get("x"), "A", "a loader that never answers delays nothing");
});

check("\"no banner\" is an answer: switching off is seen", async () => {
  const s = setup();
  await s.get("x");
  s.at(61_000);
  s.answer(async () => null);
  await s.get("x");
  await s.drain();
  assert.equal(await s.get("x"), null);
});

check("with no copy: a slow answer does not hold the page, and is kept for the next one; a failure is no banner", async () => {
  const s = setup(10);
  let release: (value: string) => void = () => undefined;
  s.answer(() => new Promise<string>((resolve) => (release = resolve)));
  const started = Date.now();
  assert.equal(await s.get("slow"), null);
  assert.ok(Date.now() - started < 500);
  release("LATE");
  await s.drain();
  assert.equal(await s.get("slow"), "LATE");
  s.answer(async () => {
    throw new Error("down");
  });
  assert.equal(await s.get("broken"), null);
});

check("a copy that could not be refreshed for hours is dropped", async () => {
  const s = setup(10);
  await s.get("x");
  s.answer(async () => {
    throw new Error("down");
  });
  s.at(3_600_001);
  assert.equal(await s.get("x"), null);
});

(async () => {
  let failed = 0;
  for (const [name, run] of checks) {
    try {
      await run();
      console.log("ok   " + name);
    } catch (error) {
      failed += 1;
      console.log("FAIL " + name);
      console.log(error instanceof Error ? error.message : String(error));
    }
  }
  console.log(checks.length - failed + " of " + checks.length + " checks passed");
  process.exit(failed === 0 ? 0 : 1);
})();

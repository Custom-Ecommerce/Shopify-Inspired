#!/usr/bin/env node
/*
 * Theme Lab screenshots (S11-B4, EP-35.US03.T04): every page, for every theme, mode and width, into apps/theme-lab/screenshots/ (git-ignored).
 * Start the lab first (`pnpm --filter @markaz/theme-lab dev`), then run `pnpm --filter @markaz/theme-lab screenshots`. It talks only to the lab on
 * localhost. Playwright is a dev dependency; its browser is NOT downloaded in CI. Locally, once: `pnpm --filter @markaz/theme-lab exec playwright install chromium`.
 *
 *   --base=http://localhost:3100   the lab's address (default)
 *   --themes=stiletto,other        only these themes (default: every theme the lab lists)
 *   --state=normal                 the data state (default normal)
 *   --channel=msedge               use an installed browser instead of Playwright's own download
 *   --pages=home,cart              only these page ids; --widths=375,1280 and --modes=dark narrow the run the same way (to retake what was missed)
 */
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "screenshots");
const arg = (name, fallback) => process.argv.find((value) => value.startsWith("--" + name + "="))?.split("=")[1] ?? fallback;
const base = arg("base", "http://localhost:3100");
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base)) {
  console.error("The screenshot script only talks to a local lab (http://localhost:<port>).");
  process.exit(1);
}
const state = arg("state", "normal");
const only = (name, all) => (arg(name, "") ? all.filter((value) => arg(name, "").split(",").includes(String(value))) : all);
const WIDTHS = only("widths", [375, 768, 1280]);
const MODES = only("modes", ["light", "dark"]);

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("Playwright is not installed. Run pnpm install, then: pnpm --filter @markaz/theme-lab exec playwright install chromium");
  process.exit(1);
}

const manifest = await (await fetch(base + "/lab/manifest")).json();
const themes = arg("themes", "") ? arg("themes", "").split(",") : manifest.themes.map((theme) => theme.slug);

const channel = arg("channel", "");
const browser = await chromium.launch(channel ? { channel } : {});
let count = 0;
const missed = [];
try {
  for (const slug of themes) {
    const theme = manifest.themes.find((entry) => entry.slug === slug);
    if (!theme) {
      console.warn("skip unknown theme " + slug);
      continue;
    }
    for (const mode of MODES.filter((value) => theme.modes.includes(value))) {
      const settings = new URLSearchParams({ theme: slug, mode, accent: "default", state, font: "theme", heroTitle: "", announcement: "" }).toString();
      for (const width of WIDTHS) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        await context.addCookies([
          { name: "theme_lab", value: encodeURIComponent(settings), url: base },
          { name: "markaz_color_mode", value: mode, url: base },
        ]);
        const page = await context.newPage();
        for (const item of manifest.pages.filter((entry) => only("pages", [entry.id]).length > 0)) {
          // ?shot=1 hides the lab's floating toggle, so it is never in a screenshot.
          const address = base + item.path + (item.path.includes("?") ? "&" : "?") + "shot=1";
          const opened = await page
            .goto(address, { waitUntil: "load", timeout: 120000 })
            .catch(() => page.goto(address, { waitUntil: "load", timeout: 180000 }))
            .then(() => true, () => false);
          if (!opened) {
            missed.push([slug, mode, width, item.id].join(" "));
            continue;
          }
          await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
          // Scroll through once so pictures that load lazily are in the full-page shot. Nothing in the page is changed.
          await page.evaluate(async () => {
            for (let y = 0; y < document.body.scrollHeight; y += 500) {
              window.scrollTo(0, y);
              await new Promise((done) => setTimeout(done, 80));
            }
            window.scrollTo(0, 0);
            await Promise.race([Promise.all([...document.images].map((image) => image.decode().catch(() => {}))), new Promise((done) => setTimeout(done, 5000))]);
          });
          // A slow server can still be sending a picture the scroll asked for: wait for every shown one, but never for long.
          await page.waitForFunction(() => [...document.images].every((image) => image.complete || image.getClientRects().length === 0), null, { timeout: 15000 }).catch(() => {});
          await page.waitForTimeout(500);
          const file = join(out, slug, mode, String(width), item.id + ".png");
          mkdirSync(dirname(file), { recursive: true });
          await page.screenshot({ path: file, fullPage: true });
          count += 1;
        }
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
console.log(count + " screenshots in " + out);
if (missed.length > 0) {
  console.error("Missed " + missed.length + ": " + missed.join(", "));
  process.exitCode = 1;
}

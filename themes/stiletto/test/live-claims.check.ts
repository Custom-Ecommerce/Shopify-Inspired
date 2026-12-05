/*
 * S11-A3: a live Stiletto store shows none of the theme's default promises (marquee, testimonials, feature highlights, delivery and returns lines, "best
 * sellers", the sign-up offer); the design's sample (src/demo/sample.ts, given only by the Theme Lab) keeps them. No test runner is needed: `pnpm --filter @markaz/theme-stiletto test`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildStilettoContent } from "../src/content";
import { stilettoSample } from "../src/demo/sample";

const here = dirname(fileURLToPath(import.meta.url));
const source = (file: string): string => readFileSync(join(here, "..", "src", file), "utf8");

const PROMISES = /worldwide|shop pay|instal+ments?|discreet|atelier|100% secure|premium quality|save on your first|best sellers|most loved|within 7 days|3-5 (business )?days|easy returns|transformed my wardrobe/i;

const store = { name: "Zara", logoUrl: null, announcement: null, currency: "PKR", locale: "en-PK", mode: "live" as const, description: null, bannerUrl: null };

const live = buildStilettoContent(store, [], []);
assert.deepEqual(live.homeConfig.marquee, []);
assert.deepEqual(live.testimonials.quotes, []);
assert.deepEqual(live.featuresConfig, []);
assert.deepEqual(live.shippingDetails, [], "no estimate saved: nothing is said about delivery");
assert.equal(live.footerConfig.newsletter, undefined);
assert.equal(PROMISES.test(JSON.stringify(live)), false, "no default promise anywhere in a live store's content");

const estimated = buildStilettoContent({ ...store, deliveryEstimate: "2 to 4 working days" }, [], []);
assert.deepEqual(estimated.shippingDetails, ["Estimated delivery: 2 to 4 working days."], "only the store's own words");

// S11-B9d2 (D-130): a live store with nothing written gets no film, banner, story or picture of the theme's.
assert.equal(live.homeConfig.hero.videoSrc, undefined);
assert.equal(live.homeConfig.hero.imageSrc, undefined);
assert.equal(live.homeConfig.hero.titleText, "Zara");
assert.equal(live.homeConfig.hero.buttonText, "", "nothing to sell: no button");
assert.equal(live.homeConfig.philosophy, null);
assert.equal(live.homeConfig.videoStory, null);
assert.equal(live.productShowcase.banner, null);
assert.deepEqual(live.feedbackImages, []);
assert.deepEqual(live.navConfig.announcement.messages, [], "no announcement: no bar, not even a welcome");
assert.equal(/https?:\/\//.test(JSON.stringify(live)), false, "no address of the theme's own");

const demo = buildStilettoContent({ ...store, mode: "demo", sample: stilettoSample }, [], []);
assert.ok(demo.homeConfig.marquee.length > 0 && demo.testimonials.quotes.length > 0 && demo.featuresConfig.length > 0 && demo.shippingDetails.length > 0, "the sample is whole");
assert.ok(demo.footerConfig.newsletter && demo.homeConfig.videoStory && demo.productShowcase.banner, "the sample keeps its sign-up box, film and banner");

// ---- an empty list draws nothing, never an empty band or a placeholder sentence
assert.ok(source("components/misc/Marquee.tsx").includes("if (messages.length === 0) return null;"));
assert.ok(source("components/misc/Features.tsx").includes("if (data.length === 0) return null;"));
assert.ok(source("components/misc/Testimonials.tsx").includes("if (!activeQuote) return null;"));
assert.ok(source("components/footer/Footer.tsx").includes("{config.newsletter ? ("));
assert.equal(source("components/product-detail/ProductAccordion.tsx").includes("not configured for this store"), false);

console.log("stiletto live-claims checks passed");

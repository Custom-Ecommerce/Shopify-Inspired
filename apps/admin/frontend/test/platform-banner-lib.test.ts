import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bannerFormChanged,
  bannerFormFrom,
  bannerPreview,
  bannerReachText,
  pktInputValue,
  pktToIso,
  toBannerRequest,
  validateBannerForm,
} from "../lib/platform-banner";
import { visibleNavGroups } from "../components/dashboard/nav-config";
import type { PlatformBanner } from "@markaz/contracts";

// S11-B9c (D-132): the pure parts of the Platform banner page.

const saved: PlatformBanner = {
  enabled: false,
  textEn: "",
  textUr: null,
  linkUrl: null,
  buttonEn: null,
  buttonUr: null,
  style: "info",
  scroll: false,
  startsAt: null,
  endsAt: null,
  audience: { mode: "all", planKeys: [] },
  dismissible: true,
  version: 0,
  revision: 0,
};

test("times are shown and read as Pakistan time", () => {
  assert.equal(pktInputValue("2026-12-01T04:00:00.000Z"), "2026-12-01T09:00");
  assert.equal(pktToIso("2026-12-01T09:00"), "2026-12-01T04:00:00.000Z");
  assert.equal(pktToIso(""), null);
  assert.equal(pktInputValue(null), "");
});

test("an untouched form is not a change, and a reason alone is not one", () => {
  const form = bannerFormFrom(saved);
  assert.equal(bannerFormChanged(form, saved), false);
  assert.equal(bannerFormChanged({ ...form, reason: "why" }, saved), false);
  assert.equal(bannerFormChanged({ ...form, textEn: "Hi" }, saved), true);
  assert.equal(bannerFormChanged({ ...form, planKeys: ["pro"] }, saved), false, "plans only count when plans are chosen");
});

test("the form is checked with the shared rules", () => {
  const form = { ...bannerFormFrom(saved), enabled: true };
  const errors = validateBannerForm(form);
  assert.ok(errors.textEn);
  assert.ok(errors.reason);
  assert.deepEqual(validateBannerForm({ ...form, textEn: "Hi", reason: "launch" }), {});
  assert.ok(validateBannerForm({ ...form, textEn: "Hi", reason: "x", linkUrl: "http://a.test", buttonEn: "Go" }).linkUrl);
  assert.ok(validateBannerForm({ ...form, textEn: "Hi", reason: "x", audienceMode: "plans" }).audience);
});

test("a save sends the whole banner with the revision it was loaded at", () => {
  const request = toBannerRequest({ ...bannerFormFrom(saved), textEn: "Hi", startsAt: "2026-12-01T09:00", reason: " r ", planKeys: ["pro"] }, 4);
  assert.equal(request.revision, 4);
  assert.equal(request.reason, "r");
  assert.equal(request.textUr, null);
  assert.equal(request.startsAt, "2026-12-01T04:00:00.000Z");
  assert.deepEqual(request.audience, { mode: "all", planKeys: [] });
});

test("the preview never draws a link that would be refused", () => {
  const form = { ...bannerFormFrom(saved), linkUrl: "javascript:alert(1)", buttonEn: "Go" };
  assert.equal(bannerPreview(form).linkUrl, null);
  assert.equal(bannerPreview(form).textEn, "Your message appears here");
  assert.equal(bannerPreview({ ...form, linkUrl: "/products" }).buttonEn, "Go");
});

test("how many stores it applies to", () => {
  const reach = { stores: 3, byPlan: { free: 2, pro: 1 } };
  assert.equal(bannerReachText(reach, { audienceMode: "all", planKeys: [] }), "Applies to 3 live stores.");
  assert.equal(bannerReachText(reach, { audienceMode: "plans", planKeys: ["pro"] }), "Applies to 1 live store of 3.");
  assert.match(bannerReachText(reach, { audienceMode: "plans", planKeys: [] }), /Choose at least one plan/);
  assert.match(bannerReachText({ stores: 3, byPlan: null }, { audienceMode: "plans", planKeys: ["pro"] }), /not available/);
});

test("the page is in the menu for whoever may read the settings", () => {
  const hrefs = (capabilities: string[]) => visibleNavGroups(capabilities).flatMap((group) => group.items.map((item) => item.href));
  assert.ok(hrefs(["settings.read"]).includes("/platform-banner"));
  assert.equal(hrefs(["overview.read"]).includes("/platform-banner"), false);
});

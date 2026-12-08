import { test } from "node:test";
import assert from "node:assert/strict";
import { SITE_PREVIEW_TTL_SECONDS, isSitePreviewTokenShape, mintSitePreviewToken, verifySitePreviewToken } from "./site-preview";

const SECRET = "unit-test-secret-of-sufficient-length";
const NOW = 1_800_000_000_000;

test("a minted token verifies with the same secret until it expires", () => {
  const token = mintSitePreviewToken(SECRET, NOW)!;
  assert.ok(isSitePreviewTokenShape(token));
  assert.equal(verifySitePreviewToken(SECRET, token, NOW), true);
  assert.equal(verifySitePreviewToken(SECRET, token, NOW + (SITE_PREVIEW_TTL_SECONDS - 1) * 1000), true);
  assert.equal(verifySitePreviewToken(SECRET, token, NOW + (SITE_PREVIEW_TTL_SECONDS + 5) * 1000), false);
});

test("another secret, a changed token, junk and a missing or short secret are all refused", () => {
  const token = mintSitePreviewToken(SECRET, NOW)!;
  assert.equal(verifySitePreviewToken("another-secret-of-sufficient-length!!", token, NOW), false);
  const [expiresAt, nonce, signature] = token.split(".");
  assert.equal(verifySitePreviewToken(SECRET, `${Number(expiresAt) + 3600}.${nonce}.${signature}`, NOW), false, "a later expiry cannot be forged");
  assert.equal(verifySitePreviewToken(SECRET, token.slice(0, -1) + (token.endsWith("A") ? "B" : "A"), NOW), false);
  for (const junk of [undefined, null, "", "x", 12, {}, "a.b.c", token + "x"]) assert.equal(verifySitePreviewToken(SECRET, junk, NOW), false, String(junk));
  assert.equal(verifySitePreviewToken(undefined, token, NOW), false);
  assert.equal(verifySitePreviewToken("short", token, NOW), false);
  assert.equal(mintSitePreviewToken(undefined, NOW), null);
  assert.equal(mintSitePreviewToken("short", NOW), null);
});

test("two tokens differ, and a token made for the seller store preview is not one of these", () => {
  assert.notEqual(mintSitePreviewToken(SECRET, NOW), mintSitePreviewToken(SECRET, NOW));
  assert.equal(isSitePreviewTokenShape("aaaa.bbbb.cccc"), false);
});

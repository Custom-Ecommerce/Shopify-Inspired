import assert from "node:assert/strict";
import { test } from "node:test";
import { crumbsFor, titleCase } from "../lib/page-titles";

// Sprint 15a (round 2): the last crumb is the page's real title, never the raw URL segment or a record id.
const labels = (rest: string) => crumbsFor(rest).map((crumb) => crumb.label);

test("a known page shows its own title, not its slug", () => {
  assert.deepEqual(labels("/account"), ["Account"]);
  assert.deepEqual(labels("/api-keys"), ["API keys"]);
  assert.deepEqual(labels("/billing"), ["Billing & Payments"]);
  assert.deepEqual(labels("/team"), ["Team"]);
  assert.deepEqual(labels("/pos"), ["POS"]);
});

test("a detail page is called what it is, an id never shows", () => {
  assert.deepEqual(labels("/products/65f1c2a9e4b0a1b2c3d4e5f6"), ["Products", "Edit product"]);
  assert.deepEqual(labels("/orders/65f1c2a9e4b0a1b2c3d4e5f6"), ["Orders", "Order details"]);
  assert.deepEqual(labels("/support/65f1c2a9e4b0a1b2c3d4e5f6"), ["Support", "Ticket"]);
  assert.deepEqual(labels("/customers/0300-1234567"), ["Customers", "Customer"]);
  assert.deepEqual(labels("/pos/receipts/65f1c2a9e4b0a1b2c3d4e5f6"), ["POS", "Receipts", "Receipt"]);
});

test("new, import and print are named by their section", () => {
  assert.deepEqual(labels("/products/new"), ["Products", "New product"]);
  assert.deepEqual(labels("/products/import"), ["Products", "Import products"]);
  assert.deepEqual(labels("/orders/print"), ["Orders", "Print orders"]);
  assert.deepEqual(labels("/support/new"), ["Support", "New ticket"]);
});

test("an unknown segment falls back to Title Case, never the raw slug", () => {
  assert.equal(titleCase("loyalty-points"), "Loyalty Points");
  assert.deepEqual(labels("/loyalty-points"), ["Loyalty Points"]);
  assert.equal(titleCase("ACCOUNT"), "Account");
});

test("a folder without a page of its own is text, not a link", () => {
  assert.deepEqual(crumbsFor("/pos/receipts/abc").map((crumb) => crumb.link), [true, false, true]);
});

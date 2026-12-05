import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PosShift } from "@markaz/contracts/pos";
import { MENU_CAPABILITY, roleMayOpen, roleSeesMenu, settingsTabsFor, roleCan } from "../lib/role-access";
import {
  canVoid,
  closedShiftRows,
  countedCashProblem,
  differenceText,
  openShiftBody,
  openShiftProblems,
  registerStorageKey,
  shiftErrorText,
  voidReasonProblem,
} from "../lib/pos-shift-view";
import { formFromPos, isPosDirty, pinErrorText, pinInput, pinProblems, posBody, posProblems } from "../lib/pos-settings-view";

// Sprint 10 (S10-B4): the shift screens, the POS settings tab, the manager PIN form, and who sees the counter, the POS tab and the PIN form.

const read = (path: string) => readFileSync(join(process.cwd(), ...path.split("/")), "utf8").replace(/\r\n/g, "\n");

test("open shift: a register name and the starting cash in whole rupees; the body is trimmed", () => {
  assert.deepEqual(openShiftProblems({ register: "Till 1", startingCash: "5,000" }), {});
  assert.deepEqual(openShiftBody({ register: " Till 1 ", startingCash: "5,000" }), { register: "Till 1", startingCash: 5000 });
  const bad = openShiftProblems({ register: " ", startingCash: "12.5" });
  assert.ok(bad.register && bad.startingCash);
  assert.match(openShiftProblems({ register: "<b>", startingCash: "0" }).register ?? "", /< or >/);
  assert.match(openShiftProblems({ register: "x".repeat(41), startingCash: "0" }).register ?? "", /40/);
  assert.equal(registerStorageKey("s1"), "markaz.pos.register.s1");
});

test("close shift: counted cash is required; the summary and the difference read as short, over or matching", () => {
  assert.equal(countedCashProblem("7,450"), null);
  assert.match(countedCashProblem("") ?? "", /Count the cash/);
  assert.equal(differenceText(-200), "Rs. 200 short");
  assert.equal(differenceText(50), "Rs. 50 over");
  assert.equal(differenceText(0), "The drawer matches.");
  const shift = { startingCash: 2000, cashSales: 6000, cashOut: 500, expectedCash: 7500, countedCash: 7300, difference: -200 } as PosShift;
  assert.deepEqual(closedShiftRows(shift).map((r) => r.label), ["Starting cash", "Cash sales", "Cash paid out", "Expected in the drawer", "Counted"]);
  assert.deepEqual(closedShiftRows({ ...shift, cashOut: 0 }).map((r) => r.label).includes("Cash paid out"), false);
  assert.match(shiftErrorText(409, "REGISTER_BUSY", null), /another register/);
  assert.match(shiftErrorText(0, null, null), /connection/);
});

test("void: only today's sale, not voided or refunded; a reason of 3 to 200 characters without < or >", () => {
  const sale = { createdAt: "2026-12-05T06:00:00.000Z", voidedAt: null, refunded: 0, status: "delivered" };
  assert.equal(canVoid(sale, "2026-12-05"), true);
  assert.equal(canVoid(sale, "2026-12-06"), false);
  assert.equal(canVoid({ ...sale, voidedAt: "2026-12-05T07:00:00.000Z", status: "cancelled" }, "2026-12-05"), false);
  assert.equal(canVoid({ ...sale, refunded: 100 }, "2026-12-05"), false);
  assert.equal(canVoid({ ...sale, createdAt: "2026-12-05T20:00:00.000Z" }, "2026-12-06"), true, "01:00 in Lahore is the next day");
  assert.equal(voidReasonProblem("wrong item"), null);
  assert.ok(voidReasonProblem("no"));
  assert.ok(voidReasonProblem("<script>"));
});

test("POS settings: the saved values fill the form; the contract's own limits and messages; only what changed is sent", () => {
  const saved = formFromPos({ cashierDiscountLimitPercent: 5, receiptHeader: "Liberty Market", receiptFooter: null, receiptStoreName: null });
  assert.deepEqual(saved, { discountLimit: "5", receiptStoreName: "", receiptHeader: "Liberty Market", receiptFooter: "" });
  assert.deepEqual(formFromPos(undefined).discountLimit, "5", "the default limit");
  assert.equal(isPosDirty(saved, { ...saved }), false);
  const form = { ...saved, discountLimit: "15", receiptFooter: "Thank you!" };
  assert.equal(isPosDirty(saved, form), true);
  assert.deepEqual(posProblems(form), {});
  assert.deepEqual(posBody(saved, form), { pos: { cashierDiscountLimitPercent: 15, receiptFooter: "Thank you!" } });
  assert.deepEqual(posBody(saved, { ...saved, receiptHeader: "" }), { pos: { receiptHeader: "" } }, "emptied text clears it");
  assert.equal(posBody(saved, saved), null);
  assert.match(posProblems({ ...saved, discountLimit: "101" })["pos.cashierDiscountLimitPercent"] ?? "", /100/);
  assert.match(posProblems({ ...saved, discountLimit: "5.5" })["pos.cashierDiscountLimitPercent"] ?? "", /whole percent/);
  assert.match(posProblems({ ...saved, receiptHeader: "x".repeat(201) })["pos.receiptHeader"] ?? "", /200/);
  assert.match(posProblems({ ...saved, receiptFooter: "<b>hi</b>" })["pos.receiptFooter"] ?? "", /< or >/);
  assert.match(posProblems({ ...saved, receiptStoreName: "y".repeat(81) })["pos.receiptStoreName"] ?? "", /80/);
});

test("manager PIN: 4 to 6 digits typed twice the same; the box keeps digits only; errors are plain", () => {
  assert.deepEqual(pinProblems("4829", "4829"), {});
  assert.deepEqual(pinProblems("482915", "482915"), {});
  assert.ok(pinProblems("482", "482").pin);
  assert.ok(pinProblems("4829157", "4829157").pin);
  assert.deepEqual(pinProblems("4829", "4828"), { confirm: "The two PINs are not the same." });
  assert.equal(pinInput("48-29 15x9"), "482915");
  assert.match(pinErrorText(403, null), /owner or a manager/);
  assert.match(pinErrorText(0, null), /was not changed/);
});

test("the PIN form never keeps the PIN: no storage, cleared before the answer, a password box", () => {
  const card = read("components/dashboard/settings/ManagerPinCard.tsx");
  assert.doesNotMatch(card, /localStorage|sessionStorage|document\.cookie/);
  assert.match(card, /setPin\(""\);\s*setConfirm\(""\);/);
  assert.match(card, /type="password"/);
  assert.match(card, /posPath\(storeId, "pin"\), jsonInit\("PUT"/);
  const approval = read("components/pos/ApprovalDialog.tsx");
  assert.doesNotMatch(approval, /localStorage|sessionStorage/);
  assert.match(approval, /type="password"/);
});

test("who sees what: the POS menu for every role with pos.sell; the POS tab for settings.write; the PIN form for pos.approve", () => {
  assert.equal(MENU_CAPABILITY["/pos"], "pos.sell");
  for (const role of ["owner", "manager", "cashier"]) assert.equal(roleSeesMenu(role, "/pos"), true, role);
  for (const role of ["staff", "support"]) {
    assert.equal(roleSeesMenu(role, "/pos"), false, role);
    assert.equal(roleMayOpen(role, "/s/abc/pos"), false, role);
    assert.equal(roleMayOpen(role, "/s/abc/pos/receipts/x"), false, role);
  }
  assert.deepEqual(settingsTabsFor("owner", ["tax", "pos"]), ["tax", "pos"]);
  assert.deepEqual(settingsTabsFor("manager", ["pos"]), ["pos"]);
  assert.deepEqual(settingsTabsFor("cashier", ["pos"]), []);
  assert.deepEqual(settingsTabsFor("staff", ["pos"]), []);
  assert.equal(roleCan("owner", "pos.approve") && roleCan("manager", "pos.approve"), true);
  assert.equal(roleCan("cashier", "pos.approve") || roleCan("staff", "pos.approve"), false);
  const tab = read("components/dashboard/settings/PosTab.tsx");
  assert.match(tab, /roleCan\(activeStore\.role, "pos\.approve"\) \? <ManagerPinCard \/> : null/);
  const view = read("components/dashboard/settings/StoreSettingsView.tsx");
  assert.match(view, /\{ value: "pos", label: "POS" \}/);
  assert.match(view, /tab === "pos" \? <PosTab/);
  const sidebar = read("components/dashboard/DashboardSidebar.tsx");
  assert.match(sidebar, /\{ href: "\/pos", label: "POS", icon: /);
});

test("the counter: full screen with Exit POS, focus on the search, the scanner buffer, F-keys, the Idempotency-Key header, and the offline message", () => {
  const counter = read("components/pos/PosCounter.tsx");
  assert.match(counter, /fixed inset-0 z-40/);
  assert.match(counter, /Exit POS/);
  assert.match(counter, /scanRef\.current\.push\(event\.key/);
  assert.match(counter, /"Idempotency-Key": attempt\.key/);
  assert.match(counter, /event\.key === "F9"/);
  assert.match(counter, /finishingRef\.current\) return; \/\/ a double click is one attempt/);
  assert.match(counter, /useOnline\(\)/);
  assert.match(counter, /size-12|h-12|h-14/, "48 px tap targets");
  const proxy = read("app/api/proxy/stores/[id]/pos/sales/route.ts");
  assert.match(proxy, /idempotency-key/i);
});

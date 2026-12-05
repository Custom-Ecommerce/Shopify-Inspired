/*
 * Checks for Stiletto's checkout form and order page: each message lands on the box the shopper can fix, the boxes join into
 * what the store keeps, and the tab keeps no phone number. No test runner is needed. From themes/stiletto run:
 *
 *   npx tsx test/checkout-fields.check.ts
 *
 * Exits non-zero on the first failing check.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { boxForField, firstErrorBox, stilettoFieldErrors, toCheckoutValues } from "../src/adapters/checkout-fields";
import type { StilettoCheckoutInput } from "../src/adapters/checkout-fields";

const address = { firstName: "Sara", lastName: "Khan", address1: "House 12, Street 4", address2: "", city: "Karachi", zip: "" };

const input = (shipping: Partial<StilettoCheckoutInput["shippingAddress"]> = {}, rest: Partial<StilettoCheckoutInput> = {}): StilettoCheckoutInput => ({
  email: "",
  phone: "0300 1234567",
  sameOnWhatsapp: true,
  whatsapp: "",
  notes: "",
  shippingAddress: { ...address, ...shipping },
  ...rest,
});

const PHONE_MESSAGE = "Enter a valid mobile number, for example 0300 1234567";

const checks: Array<[string, () => void]> = [];
const check = (name: string, run: () => void): void => {
  checks.push([name, run]);
};

check("the form has no Country box: it was required but never sent", () => {
  const form = readFileSync(new URL("../src/components/checkout/checkout-section.tsx", import.meta.url), "utf8");
  assert.equal(form.includes("-country"), false, "no Country input");
  assert.equal(form.includes("Country *"), false, "no Country label");
  assert.equal("country" in address, false);
});

check("a complete form has no messages", () => {
  assert.deepEqual(stilettoFieldErrors(input()), {});
});

check("the boxes join into what the store keeps, with the city apart", () => {
  const values = toCheckoutValues(input({ address2: "Flat 3", zip: "75500" }, { notes: "Ring the bell", email: "sara@example.pk" }));
  assert.deepEqual(values, {
    customerName: "Sara Khan",
    phone: "0300 1234567",
    whatsapp: "",
    address: "House 12, Street 4, Flat 3, 75500",
    city: "Karachi",
    email: "sara@example.pk",
    note: "Ring the bell",
  });
});

check("with the box ticked, any number left in the WhatsApp field is not sent", () => {
  assert.equal(toCheckoutValues(input({}, { sameOnWhatsapp: true, whatsapp: "0311 7654321" })).whatsapp, "");
});

check("with the box unticked, the WhatsApp number is sent and required", () => {
  assert.equal(toCheckoutValues(input({}, { sameOnWhatsapp: false, whatsapp: "0311 7654321" })).whatsapp, "0311 7654321");
  assert.deepEqual(stilettoFieldErrors(input({}, { sameOnWhatsapp: false, whatsapp: "" })), { whatsapp: "Enter your WhatsApp number" });
  assert.deepEqual(stilettoFieldErrors(input({}, { sameOnWhatsapp: false, whatsapp: "99" })), { whatsapp: PHONE_MESSAGE });
  assert.deepEqual(stilettoFieldErrors(input({}, { sameOnWhatsapp: false, whatsapp: "0311 7654321" })), {});
});

check("each empty box says what is missing", () => {
  assert.deepEqual(stilettoFieldErrors(input({ firstName: "", lastName: "", address1: "", city: "" }, { phone: "" })), {
    firstName: "Enter your first name",
    lastName: "Enter your last name",
    phone: PHONE_MESSAGE,
    address1: "Enter your full delivery address",
    city: "Enter your city",
  });
});

check("a missing last name is not also reported as a bad full name", () => {
  assert.deepEqual(stilettoFieldErrors(input({ firstName: "S", lastName: "" })), { lastName: "Enter your last name" });
});

check("a wrong email and a too-long note are marked on their boxes", () => {
  assert.deepEqual(stilettoFieldErrors(input({}, { email: "nope" })), { email: "Enter a valid email address, or leave this empty" });
  assert.deepEqual(stilettoFieldErrors(input({}, { notes: "n".repeat(501) })), { notes: "Note is too long" });
});

check("Urdu digits are accepted in the phone box", () => {
  assert.deepEqual(stilettoFieldErrors(input({}, { phone: "۰۳۰۰ ۱۲۳۴۵۶۷" })), {});
});

check("a server refusal finds its box", () => {
  for (const [field, box] of [["customerName", "firstName"], ["phone", "phone"], ["whatsapp", "whatsapp"], ["email", "email"], ["address", "address1"], ["city", "city"], ["note", "notes"]] as const) {
    assert.equal(boxForField(field), box);
  }
  assert.equal(boxForField("shoeSize"), null);
});

check("the first message is the one highest on the page", () => {
  assert.equal(firstErrorBox({ city: "x", phone: "y" }), "phone");
  assert.equal(firstErrorBox({ notes: "x", lastName: "y" }), "lastName");
  assert.equal(firstErrorBox({}), null);
});

// S11-B3 (FIX NOW A): the payment wording and the last-order memory moved to packages/storefront-data (test/order-confirmation.check.ts).
check("the checkout adapter is Stiletto's form on top of the shared checkout view, and keeps no order logic of its own", () => {
  const adapter = readFileSync(new URL("../src/adapters/checkout.ts", import.meta.url), "utf8");
  assert.match(adapter, /useCheckoutFlow\(/);
  assert.doesNotMatch(adapter, /useCartQuote|rememberLastOrder|sessionStorage/);
  for (const gone of ["last-order.ts", "order-payment.ts", "order-totals.ts"]) assert.equal(existsSync(new URL("../src/adapters/" + gone, import.meta.url)), false, gone);
});

for (const [name, run] of checks) {
  run();
  console.log("ok - " + name);
}
console.log(checks.length + " checks passed");

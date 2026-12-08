/**
 * Sprint 15 phase 4: what the marketing contact form says about its own state. Pure (no I/O, no "@/" imports) so it is tested on its own
 * (apps/seller/backend/test/marketing-redesign.test.ts). The same four things are required as the /api/contact route requires, with the same words
 * (packages/storefront-data domain/platform-contact.ts); the server still checks everything again.
 */

export const CONTACT_FIELDS = ["name", "email", "message", "consent"] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];

export type ContactErrors = Partial<Record<ContactField, string>>;

const MESSAGES: Readonly<Record<ContactField, string>> = {
  name: "Enter your name.",
  email: "Enter your email address.",
  message: "Write a message.",
  consent: "Please agree to be contacted.",
};

/** An address with something before and after the @ and a dot after it: enough to catch a typing slip before sending. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EMAIL_SHAPE_MESSAGE = "Check the email address. It should look like name@example.com.";

/** What is wrong with the form, field by field. An empty object means it can be sent. */
export function validateContact(values: Record<string, unknown>): ContactErrors {
  const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
  const errors: ContactErrors = {};
  if (text(values.name) === "") errors.name = MESSAGES.name;
  const email = text(values.email);
  if (email === "") errors.email = MESSAGES.email;
  else if (!EMAIL.test(email)) errors.email = EMAIL_SHAPE_MESSAGE;
  if (text(values.message) === "") errors.message = MESSAGES.message;
  if (!(values.consent === true || values.consent === "on" || values.consent === "true")) errors.consent = MESSAGES.consent;
  return errors;
}

/** The first field with something wrong, in the order of the form: it gets the focus. */
export function firstInvalidField(errors: ContactErrors): ContactField | null {
  return CONTACT_FIELDS.find((field) => errors[field] !== undefined) ?? null;
}

export const SEND_FAILED = "We could not send your message. Please try again.";
export const SEND_OFFLINE = "We could not reach the server. Check your connection and try again.";

export type ContactOutcome = { kind: "success" } | { kind: "error"; message: string; errors: ContactErrors };

/**
 * What the route's answer means for the visitor. Only a 2xx is a success (the route answers 2xx only when the message was kept). A refusal that names one of the
 * form's fields is shown on that field; any other refusal is shown above the button in the route's own words.
 */
export function readContactAnswer(ok: boolean, body: unknown): ContactOutcome {
  if (ok) return { kind: "success" };
  const record = (typeof body === "object" && body !== null ? body : {}) as { error?: unknown; field?: unknown };
  const message = typeof record.error === "string" && record.error.trim() !== "" ? record.error : SEND_FAILED;
  const field = CONTACT_FIELDS.find((name) => name === record.field);
  return { kind: "error", message, errors: field === undefined ? {} : { [field]: message } };
}

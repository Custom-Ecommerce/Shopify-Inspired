import {
  DEFAULT_POS_SETTINGS,
  POS_DISCOUNT_LIMIT_DEFAULT,
  POS_RECEIPT_STORE_NAME_MAX,
  POS_RECEIPT_TEXT_MAX,
  storePosUpdateSchema,
  type StorePosSettings,
} from "@markaz/contracts/pos";

/**
 * Sprint 10 (S10-B4, owner additions 3 and 4): the POS tab of the store settings and the manager PIN form. Pure: the form state, its checks (the contracts
 * storePosUpdateSchema itself, so the limits and messages are the server's), the PATCH body of the 'pos' group, and the PIN checks. The PIN is never kept:
 * the form clears it after every attempt.
 */

export { POS_RECEIPT_STORE_NAME_MAX, POS_RECEIPT_TEXT_MAX, POS_DISCOUNT_LIMIT_DEFAULT };

export interface PosSettingsForm {
  discountLimit: string;
  receiptStoreName: string;
  receiptHeader: string;
  receiptFooter: string;
}

export function formFromPos(pos: StorePosSettings | null | undefined): PosSettingsForm {
  const value = pos ?? DEFAULT_POS_SETTINGS;
  return {
    discountLimit: String(value.cashierDiscountLimitPercent),
    receiptStoreName: value.receiptStoreName ?? "",
    receiptHeader: value.receiptHeader ?? "",
    receiptFooter: value.receiptFooter ?? "",
  };
}

const sameText = (a: string, b: string): boolean => a.replace(/\r\n?/g, "\n").trim() === b.replace(/\r\n?/g, "\n").trim();

export const isPosDirty = (saved: PosSettingsForm, form: PosSettingsForm): boolean =>
  saved.discountLimit.trim() !== form.discountLimit.trim() ||
  !sameText(saved.receiptStoreName, form.receiptStoreName) ||
  !sameText(saved.receiptHeader, form.receiptHeader) ||
  !sameText(saved.receiptFooter, form.receiptFooter);

const FIELD_OF: Record<string, keyof PosSettingsForm> = {
  cashierDiscountLimitPercent: "discountLimit",
  receiptStoreName: "receiptStoreName",
  receiptHeader: "receiptHeader",
  receiptFooter: "receiptFooter",
};

/** The fields of the PATCH body, keyed as the server answers a bad field ("pos.receiptHeader"). */
export const POS_FIELD_KEYS: Record<keyof PosSettingsForm, string> = {
  discountLimit: "pos.cashierDiscountLimitPercent",
  receiptStoreName: "pos.receiptStoreName",
  receiptHeader: "pos.receiptHeader",
  receiptFooter: "pos.receiptFooter",
};

function rawBody(form: PosSettingsForm): Record<string, unknown> {
  const limit = form.discountLimit.trim();
  return {
    cashierDiscountLimitPercent: /^\d+$/.test(limit) ? Number(limit) : limit === "" ? Number.NaN : limit,
    receiptStoreName: form.receiptStoreName,
    receiptHeader: form.receiptHeader,
    receiptFooter: form.receiptFooter,
  };
}

/** Problems keyed by POS_FIELD_KEYS, with the contract's own messages (first letter in capitals). */
export function posProblems(form: PosSettingsForm): Record<string, string> {
  const parsed = storePosUpdateSchema.safeParse(rawBody(form));
  if (parsed.success) return {};
  const problems: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = FIELD_OF[String(issue.path[0])];
    if (!key) continue;
    const field = POS_FIELD_KEYS[key];
    if (problems[field]) continue;
    const message = key === "discountLimit" && !/^\d+$/.test(form.discountLimit.trim()) ? "Enter a whole percent from 0 to 100." : issue.message;
    problems[field] = message.charAt(0).toUpperCase() + message.slice(1) + (message.endsWith(".") ? "" : ".");
  }
  return problems;
}

/** The grouped PATCH body { pos: {...} } with only what changed; null when nothing did. An emptied text is sent as "" (the server clears it). */
export function posBody(saved: PosSettingsForm, form: PosSettingsForm): { pos: Record<string, unknown> } | null {
  const pos: Record<string, unknown> = {};
  if (saved.discountLimit.trim() !== form.discountLimit.trim()) pos.cashierDiscountLimitPercent = Number(form.discountLimit.trim());
  if (!sameText(saved.receiptStoreName, form.receiptStoreName)) pos.receiptStoreName = form.receiptStoreName.trim();
  if (!sameText(saved.receiptHeader, form.receiptHeader)) pos.receiptHeader = form.receiptHeader.trim();
  if (!sameText(saved.receiptFooter, form.receiptFooter)) pos.receiptFooter = form.receiptFooter.trim();
  return Object.keys(pos).length === 0 ? null : { pos };
}

// ----------------------------------------------------------------------------------------------------- manager PIN

export const PIN_PATTERN = /^\d{4,6}$/;

/** The PIN form's checks: 4 to 6 digits, typed twice the same. */
export function pinProblems(pin: string, confirm: string): Record<string, string> {
  const problems: Record<string, string> = {};
  if (!PIN_PATTERN.test(pin)) problems.pin = "The PIN must be 4 to 6 digits.";
  if (!problems.pin && confirm !== pin) problems.confirm = "The two PINs are not the same.";
  return problems;
}

/** Only digits, at most 6: what a PIN box keeps of what is typed or pasted. */
export const pinInput = (text: string): string => text.replace(/\D/g, "").slice(0, 6);

export function pinErrorText(status: number, message: string | null): string {
  if (status === 0) return "Could not reach the server. Your PIN was not changed.";
  if (status === 403) return "Only the owner or a manager can set a manager PIN.";
  if (status === 400) return message ?? "The PIN must be 4 to 6 digits.";
  return message ?? "The PIN could not be saved. Please try again.";
}

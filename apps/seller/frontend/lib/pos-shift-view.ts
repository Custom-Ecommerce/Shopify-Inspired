import { POS_CASH_MAX, POS_REGISTER_MAX, POS_VOID_REASON_MAX, pakistanDayOf, type PosSaleView, type PosShift } from "@markaz/contracts/pos";
import { formatRs } from "./format";
import { parseRupees } from "./pos-cart";

/**
 * Sprint 10 (S10-B4, EP-34.US04.T02): the shift screens of the counter. Pure: the open form (register and starting cash), the close form (counted cash),
 * and the words of the cash difference. The server computes the expected cash and the difference again; nothing here is trusted.
 */

/** The register name kept on this device, so the next shift opens on the same till. Not a secret. */
export const registerStorageKey = (storeId: string): string => `markaz.pos.register.${storeId}`;

export const DEFAULT_REGISTER = "Till 1";

export interface OpenShiftForm {
  register: string;
  startingCash: string;
}

export function openShiftProblems(form: OpenShiftForm): Record<string, string> {
  const problems: Record<string, string> = {};
  const register = form.register.trim();
  if (register === "") problems.register = "Enter the register name, such as Till 1.";
  else if (register.length > POS_REGISTER_MAX) problems.register = `At most ${POS_REGISTER_MAX} characters.`;
  else if (/[<>]/.test(register)) problems.register = "The register name cannot contain < or >.";
  const cash = parseRupees(form.startingCash);
  if (cash === null) problems.startingCash = "Enter the cash in the drawer in whole rupees (0 if empty).";
  else if (cash > POS_CASH_MAX) problems.startingCash = "That amount is too large.";
  return problems;
}

export const openShiftBody = (form: OpenShiftForm): { register: string; startingCash: number } => ({
  register: form.register.trim(),
  startingCash: parseRupees(form.startingCash) ?? 0,
});

export function countedCashProblem(text: string): string | null {
  const cash = parseRupees(text);
  if (cash === null) return "Count the cash in the drawer and enter it in whole rupees.";
  if (cash > POS_CASH_MAX) return "That amount is too large.";
  return null;
}

/** "Rs. 200 short", "Rs. 50 over", "The drawer matches". */
export function differenceText(difference: number | null): string {
  if (difference === null) return "";
  if (difference === 0) return "The drawer matches.";
  return difference < 0 ? `${formatRs(-difference)} short` : `${formatRs(difference)} over`;
}

/** The lines of a closed shift's summary, in the order a cashier counts them. */
export function closedShiftRows(shift: PosShift): { label: string; amount: string }[] {
  const rows = [
    { label: "Starting cash", amount: formatRs(shift.startingCash) },
    { label: "Cash sales", amount: formatRs(shift.cashSales ?? 0) },
  ];
  if ((shift.cashOut ?? 0) > 0) rows.push({ label: "Cash paid out", amount: `-${formatRs(shift.cashOut ?? 0)}` });
  rows.push({ label: "Expected in the drawer", amount: formatRs(shift.expectedCash ?? 0) });
  rows.push({ label: "Counted", amount: formatRs(shift.countedCash ?? 0) });
  return rows;
}

export function shiftErrorText(status: number, code: string | null, message: string | null): string {
  if (status === 0) return "Could not reach the server. Check the connection and try again.";
  if (code === "SHIFT_ALREADY_OPEN") return "You already have an open shift. Reload the page to continue it.";
  if (code === "REGISTER_BUSY") return "Someone else has a shift open on this register. Choose another register name.";
  if (code === "SHIFT_CHANGED") return "The shift changed on another screen. Reload the page and count again.";
  if (code === "NOT_YOUR_SHIFT") return "This shift belongs to another cashier.";
  return message ?? "The shift could not be saved. Please try again.";
}

/** A sale can be voided on the day it was made (Pakistan time), before any refund, once. The server checks the same again. */
export const canVoid = (sale: Pick<PosSaleView, "createdAt" | "voidedAt" | "refunded" | "status">, today: string): boolean =>
  sale.voidedAt === null && sale.status !== "cancelled" && sale.refunded === 0 && pakistanDayOf(new Date(sale.createdAt)) === today;

/** The void reason: 3 to POS_VOID_REASON_MAX characters, no < or >, as posVoidRequestSchema asks. */
export function voidReasonProblem(reason: string): string | null {
  const text = reason.trim();
  if (text.length < 3) return "Write why the sale is voided (at least 3 characters).";
  if (text.length > POS_VOID_REASON_MAX) return `At most ${POS_VOID_REASON_MAX} characters.`;
  if (/[<>]/.test(text)) return "The reason cannot contain < or >.";
  return null;
}

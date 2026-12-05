import { z } from 'zod';
import { ALL_ORDER_PAYMENT_METHODS, ORDER_CHANNELS } from './sales-channel';

/*
 * Sprint 8 (S8-B7, D-118): the sales report of a store, a CSV download for the owner and a manager. It holds NO customer name, phone, email or address.
 * from and to are Pakistan calendar days, both included (as the order list reads them).
 */

export const SALES_REPORT_ROW_CAP = 10_000;
export const SALES_REPORT_MAX_DAYS = 366;

export const SALES_REPORT_STATUSES = ['pending', 'confirmed', 'processing', 'dispatched', 'delivered', 'cancelled', 'returned'] as const;
/**
 * cod: cash on delivery (an online order with no recorded method is one). card: the gateway online, a card at the counter. Sprint 10 (S10-B5): the counter
 * methods cash, jazzcash, easypaisa and other.
 */
export const SALES_REPORT_METHODS = ALL_ORDER_PAYMENT_METHODS;
/** Sprint 10 (S10-B5): online (the storefront; an order with no channel is one) or pos (the counter). */
export const SALES_REPORT_CHANNELS = ORDER_CHANNELS;

/**
 * The columns. Sprint 10 (S10-B5) added the last six at the END, so a sheet built on the Sprint 8 columns keeps working: the channel, the counter's receipt
 * number, cashier (the name printed on the receipt), register, the time its cash shift was opened, and the split payments ("Cash 500 + Card 300").
 */
export const SALES_REPORT_COLUMNS = [
  'Order number',
  'Date (ISO)',
  'Status',
  'Payment method',
  'Subtotal',
  'Discount',
  'Delivery',
  'Tax',
  'Total',
  'Commission',
  'Channel',
  'Receipt number',
  'Cashier',
  'Register',
  'Shift opened (ISO)',
  'Payments',
] as const;

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'use the format YYYY-MM-DD', abort: true })
  .refine((value) => {
    const date = new Date(value + 'T00:00:00.000Z');
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'this is not a real date');

/** GET /api/stores/:id/reports/sales?from&to&status&method&channel */
export const salesReportQuerySchema = z.strictObject({
  from: day.optional(),
  to: day.optional(),
  status: z.enum(SALES_REPORT_STATUSES, { error: 'choose an order status' }).optional(),
  method: z.enum(SALES_REPORT_METHODS, { error: 'choose a payment method' }).optional(),
  channel: z.enum(SALES_REPORT_CHANNELS, { error: 'choose online or pos' }).optional(),
});
export type SalesReportQuery = z.output<typeof salesReportQuerySchema>;
export type SalesReportStatus = (typeof SALES_REPORT_STATUSES)[number];
export type SalesReportMethod = (typeof SALES_REPORT_METHODS)[number];
export type SalesReportChannel = (typeof SALES_REPORT_CHANNELS)[number];

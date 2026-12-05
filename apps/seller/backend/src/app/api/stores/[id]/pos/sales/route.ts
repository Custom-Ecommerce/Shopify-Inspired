import { NextResponse, type NextRequest } from 'next/server';
import type { PosSaleRequest } from '@markaz/contracts';
import { posSaleRequestSchema } from '@/lib/contracts';
import { handleRouteError } from '@/lib/http';
import { requireIdempotencyKey } from '@/lib/idempotency';
import { createSale, listSales, toPosReceipt, toPosSaleView } from '@/lib/pos-sales';
import { sellerCan } from '@/lib/services';
import { NO_STORE_HEADERS, json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/stores/:id/pos/sales[?shiftId=] (Sprint 10, EP-34.US03.T02). Capability pos.receipts. A cashier reads their own counter sales; the owner and a
 * manager (pos.shifts.manage) read the store's. Newest first, at most 50.
 *
 *   200 { sales }   401   403
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const { id } = await context.params;
    const { storeId, actor } = await prepareTeamRoute<undefined>(request, id, null, 'pos.receipts');
    const shiftId = request.nextUrl.searchParams.get('shiftId');
    return json(await listSales(storeId, actor, sellerCan(actor.role, 'pos.shifts.manage'), shiftId && shiftId !== '' ? shiftId : null));
  } catch (err) {
    return handleRouteError(err);
  }
}

/**
 * POST /api/stores/:id/pos/sales  { lines, discount?, payments, customerPhone?, approval? }  header Idempotency-Key (Sprint 10, EP-34.US03.T01).
 * Capability pos.sell. Prices and tax are the server's (a line's unitPrice is dropped by the schema). One key = one sale: the same key and body again
 * answers the first sale (200, Idempotent-Replay: true).
 *
 *   201 { sale, receipt }   200 replay   400 { field } | IDEMPOTENCY_KEY_REQUIRED   401   403 CAPABILITY_DENIED | POS_APPROVAL_REQUIRED | PIN_INVALID
 *   404   409 SHIFT_NOT_OPEN | OUT_OF_STOCK | IDEMPOTENCY_CONFLICT | PIN_NOT_SET   422 PRODUCT_UNAVAILABLE | POS_PAYMENT_SHORT | POS_PAYMENT_INVALID   429 PIN_LOCKED
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const { id } = await context.params;
    const { storeId, actor, body } = await prepareTeamRoute<PosSaleRequest>(request, id, posSaleRequestSchema, 'pos.sell');
    const key = requireIdempotencyKey(request.headers);
    const { order, replayed } = await createSale(storeId, actor, body, key);
    const payload = { sale: toPosSaleView(order), receipt: toPosReceipt(order) };
    if (replayed) return NextResponse.json(payload, { status: 200, headers: { ...NO_STORE_HEADERS, 'Idempotent-Replay': 'true' } });
    return json(payload, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

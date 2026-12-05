import type { NextRequest } from 'next/server';
import { handleRouteError } from '@/lib/http';
import { getSale } from '@/lib/pos-sales';
import { json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/stores/:id/pos/sales/:saleId (Sprint 10, EP-34.US03.T02). Capability pos.receipts. One counter sale and its receipt (a reprint is the receipt the
 * sale stored: store name, header, footer and cashier as they were).
 *
 *   200 { sale, receipt, share: { text, whatsappUrl } }   401   403   404 POS_SALE_NOT_FOUND
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string; saleId: string }> }): Promise<Response> {
  try {
    const { id, saleId } = await context.params;
    const { storeId } = await prepareTeamRoute<undefined>(request, id, null, 'pos.receipts');
    return json(await getSale(storeId, saleId));
  } catch (err) {
    return handleRouteError(err);
  }
}

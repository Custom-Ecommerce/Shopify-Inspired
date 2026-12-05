import type { NextRequest } from 'next/server';
import { handleRouteError } from '@/lib/http';
import { searchCatalog } from '@/lib/pos-counter';
import { json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/stores/:id/pos/products?q= (Sprint 10, S10-B4, EP-34.US04.T01). Capability pos.sell. The counter search: an exact barcode or SKU (a scan), then names
 * with every word; only products sold at the counter. At most 20. Prices and stock are for showing; the sale prices again.
 *
 *   200 { products }   401   403
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const { id } = await context.params;
    const { storeId } = await prepareTeamRoute<undefined>(request, id, null, 'pos.sell');
    return json(await searchCatalog(storeId, request.nextUrl.searchParams.get('q')));
  } catch (err) {
    return handleRouteError(err);
  }
}

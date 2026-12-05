import type { NextRequest } from 'next/server';
import { handleRouteError } from '@/lib/http';
import { counterContext } from '@/lib/pos-counter';
import { json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/stores/:id/pos/context (Sprint 10, S10-B4, EP-34.US04). Capability pos.sell. What the counter screen needs: the name on the receipt, the store tax,
 * the cashier discount limit, who can approve with a PIN (never the PIN), the person's own open shift.
 *
 *   200 PosCounterContext   401   403   404
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const { id } = await context.params;
    const { storeId, actor } = await prepareTeamRoute<undefined>(request, id, null, 'pos.sell');
    return json(await counterContext(storeId, actor));
  } catch (err) {
    return handleRouteError(err);
  }
}

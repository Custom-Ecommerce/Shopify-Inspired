import type { NextRequest } from 'next/server';
import { posShiftCloseRequestSchema } from '@/lib/contracts';
import { handleRouteError } from '@/lib/http';
import { closeShift, type CloseInput } from '@/lib/pos-shifts';
import { sellerCan } from '@/lib/services';
import { json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/stores/:id/pos/shifts/:shiftId/close  { countedCash, revision, reason? } (Sprint 10, EP-34.US02.T04). Capability pos.shift. The cashier closes their
 * own shift; the owner or a manager (pos.shifts.manage) may force close another cashier's with a reason. Expected cash = starting cash + the shift's cash POS
 * orders; the difference is counted - expected. ONE compare-and-set on the revision, then an audit entry.
 *
 *   200 { shift }   400 { field }   401   403 NOT_YOUR_SHIFT   404   409 SHIFT_NOT_OPEN | SHIFT_CHANGED
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string; shiftId: string }> }): Promise<Response> {
  try {
    const { id, shiftId } = await context.params;
    const { storeId, actor, body } = await prepareTeamRoute<CloseInput>(request, id, posShiftCloseRequestSchema, 'pos.shift');
    return json({ shift: await closeShift(storeId, actor, shiftId, body, sellerCan(actor.role, 'pos.shifts.manage')) });
  } catch (err) {
    return handleRouteError(err);
  }
}

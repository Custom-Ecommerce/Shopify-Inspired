import type { NextRequest } from 'next/server';
import { posShiftOpenRequestSchema } from '@/lib/contracts';
import { handleRouteError } from '@/lib/http';
import { listShifts, openShift } from '@/lib/pos-shifts';
import { sellerCan } from '@/lib/services';
import { json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/stores/:id/pos/shifts (Sprint 10, EP-34.US02.T04, D-124). Capability pos.shift. A cashier reads their own shifts; the owner and a manager
 * (pos.shifts.manage) read every shift of the store. Newest first, at most 50.
 *
 *   200 { shifts }   401   403
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const { id } = await context.params;
    const { storeId, actor } = await prepareTeamRoute<undefined>(request, id, null, 'pos.shift');
    return json(await listShifts(storeId, actor, sellerCan(actor.role, 'pos.shifts.manage')));
  } catch (err) {
    return handleRouteError(err);
  }
}

/**
 * POST /api/stores/:id/pos/shifts  { register, startingCash } (Sprint 10). Capability pos.shift. Opens a shift for the signed-in person. One open shift per
 * cashier and per register (unique partial indexes: a race lets one win).
 *
 *   201 { shift }   400 { field }   401   403   409 SHIFT_ALREADY_OPEN | REGISTER_BUSY
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const { id } = await context.params;
    const { storeId, actor, body } = await prepareTeamRoute<{ register: string; startingCash: number }>(request, id, posShiftOpenRequestSchema, 'pos.shift');
    return json({ shift: await openShift(storeId, actor, body) }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

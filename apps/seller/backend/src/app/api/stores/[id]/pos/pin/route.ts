import type { NextRequest } from 'next/server';
import { managerPinSetRequestSchema } from '@/lib/contracts';
import { handleRouteError } from '@/lib/http';
import { setManagerPin } from '@/lib/pos-pin';
import { json, prepareTeamRoute } from '@/lib/team-routes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * PUT /api/stores/:id/pos/pin  { pin } (Sprint 10, EP-34.US02.T02, D-124). The signed-in OWNER or MANAGER sets (or replaces) their own manager PIN (capability
 * pos.approve). Order: authenticate -> seller -> parse (400 + field) -> DB -> id -> store access with the capability (403) -> ONE upsert of the hash -> audit (never
 * the PIN). Only a salted hash is stored; a new PIN also clears a lock.
 *
 *   200 { set: true }   400 ACCOUNT_BODY_INVALID { field: pin }   401   403
 */
export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const { id } = await context.params;
    const { storeId, actor, body } = await prepareTeamRoute<{ pin: string }>(request, id, managerPinSetRequestSchema, 'pos.approve');
    return json(await setManagerPin(storeId, actor, body.pin));
  } catch (err) {
    return handleRouteError(err);
  }
}

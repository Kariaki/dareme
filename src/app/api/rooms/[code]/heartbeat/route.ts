import { callerAndCode, errorResponse, ok } from '@/lib/rooms/http';
import { heartbeat } from '@/lib/rooms/presence';
import { roomRepo } from '@/lib/rooms/supabaseRepo';

/** "Still here": refreshes presence and applies grace-period / host-transfer rules for the room. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }): Promise<Response> {
  const cc = await callerAndCode(req, params);
  if (cc instanceof Response) return cc;
  const now = Date.now();
  const res = await heartbeat(roomRepo(), { code: cc.code, ownerId: cc.caller.ownerId }, now);
  if (!res.ok) return errorResponse(res.error);
  return ok({ state: res.state, version: res.version, now });
}

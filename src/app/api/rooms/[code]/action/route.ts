import { z } from 'zod';
import { callerAndCode, errorResponse, ok, readBody } from '@/lib/rooms/http';
import { act } from '@/lib/rooms/service';
import { roomRepo } from '@/lib/rooms/supabaseRepo';

// Only client actions are accepted; `by` is never read from the body (the server sets it from the caller).
const Body = z.object({
  type: z.enum(['LEAVE', 'START', 'REVEAL', 'ACCEPT', 'COMPLETE', 'SKIP', 'TIME_UP', 'HOST_SKIP']),
  turnId: z.string().min(1).max(80).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }): Promise<Response> {
  const cc = await callerAndCode(req, params);
  if (cc instanceof Response) return cc;
  const body = await readBody(req, Body);
  if (!body) return errorResponse('bad_request');
  const now = Date.now();
  const res = await act(roomRepo(), { code: cc.code, ownerId: cc.caller.ownerId, action: { type: body.type, turnId: body.turnId } }, now);
  if (!res.ok) return errorResponse(res.error);
  return ok({ state: res.state, version: res.version, now });
}

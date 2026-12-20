import { z } from 'zod';
import { AvatarSchema, NicknameInput, callerAndCode, errorResponse, ok, readBody } from '@/lib/rooms/http';
import { joinRoom } from '@/lib/rooms/service';
import { roomRepo } from '@/lib/rooms/supabaseRepo';

const Body = z.object({ nickname: NicknameInput, avatar: AvatarSchema });

/** Join a waiting room, or reconnect to a room this device already plays in. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }): Promise<Response> {
  const cc = await callerAndCode(req, params);
  if (cc instanceof Response) return cc;
  const body = await readBody(req, Body);
  if (!body) return errorResponse('bad_request');
  const res = await joinRoom(roomRepo(), { code: cc.code, ownerId: cc.caller.ownerId, ...body }, Date.now());
  if ('error' in res) return errorResponse(res.error);
  return ok(res);
}

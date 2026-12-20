import { z } from 'zod';
import { GameConfigSchema } from '@/engine/schemas';
import { getCaller } from '@/lib/auth/getCaller';
import { AvatarSchema, NicknameInput, errorResponse, ok, readBody } from '@/lib/rooms/http';
import { createRoom } from '@/lib/rooms/service';
import { roomRepo } from '@/lib/rooms/supabaseRepo';

const Body = z.object({ name: z.string().max(200).default(''), config: GameConfigSchema, nickname: NicknameInput, avatar: AvatarSchema });

/** Create a room; the caller becomes its host. */
export async function POST(req: Request): Promise<Response> {
  const caller = await getCaller(req);
  if (!caller) return errorResponse('no_session');
  const body = await readBody(req, Body);
  if (!body) return errorResponse('bad_request');
  const res = await createRoom(roomRepo(), { ownerId: caller.ownerId, ...body }, Date.now());
  if ('error' in res) return errorResponse(res.error);
  return ok(res, 201);
}

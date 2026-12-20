import { z } from 'zod';
import { AVATARS } from '@/content/avatars';
import { getCaller, type Caller } from '@/lib/auth/getCaller';
import { normaliseCode } from './code';
import type { RoomError } from './repo';

/** HTTP status for each room/engine error. Body is always `{ error }`. */
export function statusFor(error: RoomError): number {
  switch (error) {
    case 'not_found': return 404;
    case 'expired': return 410;
    case 'room_full': case 'in_progress': case 'stale_turn': case 'invalid_transition': case 'not_waiting': return 409;
    case 'not_host': case 'not_your_turn': case 'unauthorised': return 403;
    default: return 400;
  }
}

export const errorResponse = (error: RoomError | 'bad_request' | 'no_session', extra?: Record<string, unknown>) =>
  Response.json(
    { error, ...extra },
    { status: error === 'bad_request' ? 400 : error === 'no_session' ? 401 : statusFor(error), headers: { 'cache-control': 'no-store' } },
  );

export const ok = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export const AvatarSchema = z.string().refine((id) => AVATARS.some((a) => a.id === id), 'unknown avatar');
export const NicknameInput = z.string().max(200);

export async function readBody<T>(req: Request, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const text = await req.text();
    const parsed = schema.safeParse(text ? JSON.parse(text) : {});
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Resolves the caller and the room code param; returns a ready error response when either is missing. */
export async function callerAndCode(req: Request, params: Promise<{ code: string }>): Promise<{ caller: Caller; code: string } | Response> {
  const caller = await getCaller(req);
  if (!caller) return errorResponse('no_session');
  const code = normaliseCode((await params).code);
  if (!code) return errorResponse('not_found');
  return { caller, code };
}

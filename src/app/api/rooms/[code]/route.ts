import { COUPLES_PLAYERS, MAX_PLAYERS } from '@/engine/constants';
import { callerAndCode, errorResponse, ok } from '@/lib/rooms/http';
import { getRoom } from '@/lib/rooms/service';
import { roomRepo } from '@/lib/rooms/supabaseRepo';

/** The live room for members; non-members learn only whether they can join. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }): Promise<Response> {
  const cc = await callerAndCode(req, params);
  if (cc instanceof Response) return cc;
  const repo = roomRepo();
  const now = Date.now();
  const rec = await getRoom(repo, cc.code, now);
  if (!rec) return errorResponse('not_found');
  if (rec.state.status === 'expired') return errorResponse('expired');
  const meId = await repo.findPlayerId(rec.roomId, cc.caller.ownerId);
  const slot = meId ? rec.state.players.find((p) => p.id === meId) : undefined;
  if (!slot || slot.left) {
    const active = rec.state.players.filter((p) => !p.left).length;
    const cap = rec.mode === 'couples' ? COUPLES_PLAYERS : MAX_PLAYERS;
    const reason = rec.state.status !== 'waiting' ? 'in_progress' : active >= cap ? 'room_full' : undefined;
    return errorResponse('unauthorised', { canJoin: !reason, reason, name: rec.name, mode: rec.mode, playerCount: active });
  }
  return ok({ state: rec.state, version: rec.version, meId, name: rec.name, code: rec.code, now });
}

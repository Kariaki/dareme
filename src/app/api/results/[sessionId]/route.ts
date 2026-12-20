import { computeAllResults } from '@/engine/persona';
import { getCaller } from '@/lib/auth/getCaller';
import type { ResultsBundle } from '@/lib/results';
import { errorResponse, ok } from '@/lib/rooms/http';
import { roomRepo } from '@/lib/rooms/supabaseRepo';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A finished room's results, for members of that room. */
export async function GET(req: Request, { params }: { params: Promise<{ sessionId: string }> }): Promise<Response> {
  const caller = await getCaller(req);
  if (!caller) return errorResponse('no_session');
  const { sessionId } = await params;
  if (!UUID.test(sessionId)) return errorResponse('not_found');
  const repo = roomRepo();
  const rec = await repo.getBySessionId(sessionId);
  if (!rec) return errorResponse('not_found');
  const meId = await repo.findPlayerId(rec.roomId, caller.ownerId);
  if (!meId) return errorResponse('unauthorised');
  if (rec.state.status !== 'completed') return errorResponse('in_progress');
  const bundle: ResultsBundle = {
    sessionId, mode: rec.mode, config: rec.state.config, meId, results: computeAllResults(rec.state), finishedAt: rec.state.updatedAt,
  };
  return ok(bundle);
}

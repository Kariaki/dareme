import { GRACE_MS, HOST_ABSENT_MS } from '@/engine/constants';
import type { Action, GameState } from '@/engine/types';
import type { RoomRepo } from './repo';
import { getRoom, mutate, type ActResult } from './service';

/**
 * Presence rules, applied lazily whenever a phone heartbeats (no background jobs):
 * - unseen for GRACE_MS → disconnected; seen again → connected. A dropped connection alone never costs a turn.
 * - host unseen for HOST_ABSENT_MS → host passes to the earliest-joined player who is present.
 * Players without a last-seen time are left alone.
 */
export function reconcilePresence(state: GameState, lastSeen: Record<string, number>, now: number): Action[] {
  if (state.status !== 'waiting' && state.status !== 'in_progress') return [];
  const actions: Action[] = [];
  const connectedAfter = new Map<string, boolean>();
  for (const p of state.players) {
    if (p.left) continue;
    const seen = lastSeen[p.id];
    if (seen === undefined) {
      connectedAfter.set(p.id, p.connected);
      continue;
    }
    const fresh = now - seen <= GRACE_MS;
    if (fresh !== p.connected) actions.push({ type: 'SET_CONNECTED', playerId: p.id, connected: fresh });
    connectedAfter.set(p.id, fresh);
  }

  const hostSeen = lastSeen[state.hostId];
  if (hostSeen !== undefined && now - hostSeen > HOST_ABSENT_MS) {
    const next = state.players
      .filter((p) => !p.left && p.id !== state.hostId && connectedAfter.get(p.id))
      .filter((p) => lastSeen[p.id] !== undefined && now - lastSeen[p.id] <= HOST_ABSENT_MS)
      .sort((a, b) => a.joinOrder - b.joinOrder)[0];
    if (next) actions.push({ type: 'TRANSFER_HOST', to: next.id });
  }
  return actions;
}

/** A phone says "still here": record it, then apply any presence changes for the whole room. */
export async function heartbeat(repo: RoomRepo, input: { code: string; ownerId: string }, now: number): Promise<ActResult> {
  const rec = await getRoom(repo, input.code, now);
  if (!rec) return { ok: false, error: 'not_found' };
  const playerId = await repo.findPlayerId(rec.roomId, input.ownerId);
  if (!playerId || !rec.state.players.some((p) => p.id === playerId)) return { ok: false, error: 'unauthorised' };
  await repo.touch(rec.roomId, playerId, now);
  const seen = await repo.lastSeen(rec.roomId);
  if (reconcilePresence(rec.state, seen, now).length === 0) return { ok: true, state: rec.state, version: rec.version };
  return mutate(repo, input.code, now, (fresh) => reconcilePresence(fresh.state, seen, now));
}

export { idleSkipMs, isStalled } from './stall';

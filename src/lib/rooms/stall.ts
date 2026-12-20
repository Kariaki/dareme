import { currentTurn } from '@/engine/machine';
import { IDLE_SKIP_MS } from '@/engine/constants';
import type { Dare, GameState } from '@/engine/types';

/** Idle window before the host may skip a turn; e2e shortens it with NEXT_PUBLIC_IDLE_SKIP_MS. */
export function idleSkipMs(): number {
  const n = Number(process.env.NEXT_PUBLIC_IDLE_SKIP_MS);
  return Number.isFinite(n) && n > 0 ? n : IDLE_SKIP_MS;
}

/**
 * True when the current turn has sat too long and the host should be offered "Skip turn":
 * after the dare's duration (timer on) or the idle window (timer off), counted from the reveal;
 * before a reveal, the idle window counted from when the turn began.
 */
export function isStalled(state: GameState, dares: Dare[], now: number, idleMs: number = idleSkipMs()): boolean {
  const turn = currentTurn(state);
  if (!turn) return false;
  if (turn.status === 'awaiting_player' || turn.revealedAt === null) {
    // From the moment this turn began: the previous turn resolving (presence changes bump
    // state.updatedAt and must not reset the clock), or the last change for the first turn.
    const began = state.turns.at(-2)?.resolvedAt ?? state.updatedAt;
    return now - began > idleMs;
  }
  const dare = dares.find((d) => d.id === turn.dareId);
  const limit = state.config.timer && dare ? dare.durationSec * 1000 : idleMs;
  return now - turn.revealedAt > limit;
}

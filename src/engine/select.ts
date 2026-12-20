import { nextRng } from './rng';
import type { Dare, Difficulty, GameState } from './types';

const POOL: Record<Difficulty, Difficulty[]> = {
  chill: ['chill'],
  spicy: ['chill', 'spicy'],
  chaos: ['chill', 'spicy', 'chaos'],
};

/** Dares allowed by the game's mode, difficulty and player count. */
export function eligibleDares(state: GameState, dares: Dare[]): Dare[] {
  const active = state.players.filter((p) => !p.left).length;
  const pool = POOL[state.config.difficulty];
  return dares.filter(
    (d) => d.modes.includes(state.config.mode) && pool.includes(d.difficulty) && d.minPlayers <= Math.max(active, 1),
  );
}

/**
 * Foundation version: uniform choice, avoiding repeats. Track 1 replaces the internals
 * (weights, category spacing) without changing the signature.
 */
export function pickDare(state: GameState, playerId: string, dares: Dare[]): { dareId: string; rng: number } {
  const eligible = eligibleDares(state, dares);
  // Never cross the game mode (family games must stay family-safe). Relax difficulty only.
  const active = Math.max(state.players.filter((p) => !p.left).length, 1);
  const base = eligible.length
    ? eligible
    : dares.filter((d) => d.modes.includes(state.config.mode) && d.minPlayers <= active);
  if (!base.length) throw new Error(`No dares available for mode "${state.config.mode}"`);
  const mine = state.turns.filter((t) => t.playerId === playerId && t.dareId).map((t) => t.dareId);
  const lastMine = mine.at(-1);
  const used = new Set(state.usedDareIds);

  const candidates =
    [base.filter((d) => !used.has(d.id)), base.filter((d) => !mine.includes(d.id)), base.filter((d) => d.id !== lastMine), base]
      .find((list) => list.length > 0) ?? base;

  const { value, rng } = nextRng(state.rng);
  return { dareId: candidates[Math.floor(value * candidates.length)].id, rng };
}

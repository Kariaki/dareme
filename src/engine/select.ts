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
 * Target share of picks per difficulty in each pool: harder settings lean towards harder dares.
 * Each dare's weight is its difficulty's share divided by how many eligible dares have that
 * difficulty, so the lean holds whatever the deck's mix is (Chaos: 1/6 chill, 2/6 spicy, 3/6 chaos).
 */
const WEIGHTS: Record<Difficulty, Record<Difficulty, number>> = {
  chill: { chill: 1, spicy: 0, chaos: 0 },
  spicy: { chill: 1, spicy: 2, chaos: 0 },
  chaos: { chill: 1, spicy: 2, chaos: 3 },
};

/**
 * Choose the next dare for `playerId`. Deterministic: only `state.rng` drives the choice.
 * 1. Eligible by mode, difficulty pool and player count (difficulty relaxes, mode never does).
 * 2. No repeats: unused in this game → not had by this player → not this player's last dare.
 * 3. Avoid the previous turn's category when another category is available.
 * 4. Weighted pick by difficulty.
 */
export function pickDare(state: GameState, playerId: string, dares: Dare[]): { dareId: string; rng: number } {
  const eligible = eligibleDares(state, dares);
  // Never cross the game mode (family games must stay family-safe). Relax difficulty only.
  const active = Math.max(state.players.filter((p) => !p.left).length, 1);
  const base = eligible.length
    ? eligible
    : dares.filter((d) => d.modes.includes(state.config.mode) && d.minPlayers <= active);
  if (!base.length) throw new Error(`No dares available for mode "${state.config.mode}"`);

  const byId = new Map(dares.map((d) => [d.id, d]));
  const shown = state.turns.filter((t) => t.dareId);
  const mine = shown.filter((t) => t.playerId === playerId).map((t) => t.dareId);
  const lastMine = mine.at(-1);
  const lastCategory = byId.get(shown.at(-1)?.dareId ?? '')?.category;
  const used = new Set(state.usedDareIds);

  const fresh =
    [base.filter((d) => !used.has(d.id)), base.filter((d) => !mine.includes(d.id)), base.filter((d) => d.id !== lastMine), base]
      .find((list) => list.length > 0) ?? base;
  const spaced = fresh.filter((d) => d.category !== lastCategory);
  const candidates = spaced.length ? spaced : fresh;

  const weights = WEIGHTS[state.config.difficulty];
  const perDifficulty = new Map<Difficulty, number>();
  for (const d of base) perDifficulty.set(d.difficulty, (perDifficulty.get(d.difficulty) ?? 0) + 1);
  // A dare outside the pool (difficulty relaxed) still needs a chance to be picked.
  const weightOf = (d: Dare) => (weights[d.difficulty] || 1) / perDifficulty.get(d.difficulty)!;
  const total = candidates.reduce((sum, d) => sum + weightOf(d), 0);
  const { value, rng } = nextRng(state.rng);
  let target = value * total;
  for (const d of candidates) {
    target -= weightOf(d);
    if (target < 0) return { dareId: d.id, rng };
  }
  return { dareId: candidates[candidates.length - 1].id, rng };
}

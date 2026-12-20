import { CATEGORIES, DIFFICULTIES } from './constants';
import { DARES } from '@/content/dares';
import type { Category, Dare, Difficulty, GameState, PlayerStats } from './types';

const zeros = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;

/** Competition ranking by score: equal scores share a rank (1, 1, 3). Null in solo. */
export function rankOf(state: GameState, playerId: string): number | null {
  if (state.config.mode === 'solo' || state.players.length < 2) return null;
  const mine = state.tally[playerId]?.score ?? 0;
  return 1 + state.players.filter((p) => (state.tally[p.id]?.score ?? 0) > mine).length;
}

export function computeStats(state: GameState, playerId: string, dares: Dare[] = DARES): PlayerStats {
  const turns = state.turns.filter((t) => t.playerId === playerId);
  const byId = new Map(dares.map((d) => [d.id, d]));
  const completedByCategory = zeros<Category>(CATEGORIES);
  const completedByDifficulty = zeros<Difficulty>(DIFFICULTIES);

  let presented = 0, accepted = 0, completed = 0, skipped = 0, timedOut = 0, abandoned = 0;
  for (const t of turns) {
    if (t.dareId) presented++;
    if (t.wasAccepted) accepted++;
    if (t.status === 'completed') {
      completed++;
      const d = t.dareId ? byId.get(t.dareId) : undefined;
      if (d) {
        completedByCategory[d.category]++;
        completedByDifficulty[d.difficulty]++;
      }
    }
    if (t.status === 'skipped') skipped++;
    if (t.status === 'timed_out') timedOut++;
    if (t.wasAccepted && (t.status === 'skipped' || t.status === 'timed_out')) abandoned++;
  }
  const resolved = completed + skipped + timedOut;
  const top = Math.max(...CATEGORIES.map((c) => completedByCategory[c]));

  return {
    presented, accepted, completed, skipped, timedOut, abandoned, resolved,
    completionRate: resolved ? completed / resolved : 0,
    skipRate: resolved ? (skipped + timedOut) / resolved : 0,
    completedByCategory,
    completedByDifficulty,
    longestStreak: state.tally[playerId]?.longestStreak ?? 0,
    points: state.tally[playerId]?.score ?? 0,
    rank: rankOf(state, playerId),
    playerCount: state.players.length,
    favouriteCategory: top > 0 ? CATEGORIES.find((c) => completedByCategory[c] === top)! : null,
  };
}

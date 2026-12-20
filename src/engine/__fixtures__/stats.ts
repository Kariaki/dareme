import { CATEGORIES, DIFFICULTIES } from '../constants';
import type { Category, Difficulty, PlayerStats } from '../types';

/** Hand-built PlayerStats for persona tests. Rates are derived from the counts. */
export function fixture(o: {
  completed: number; skipped?: number; timedOut?: number; abandoned?: number;
  cat?: Partial<Record<Category, number>>; diff?: Partial<Record<Difficulty, number>>;
  points?: number; rank?: number | null; playerCount?: number;
}): PlayerStats {
  const skipped = o.skipped ?? 0, timedOut = o.timedOut ?? 0;
  const resolved = o.completed + skipped + timedOut;
  const completedByCategory = Object.fromEntries(CATEGORIES.map((c) => [c, o.cat?.[c] ?? 0])) as Record<Category, number>;
  const completedByDifficulty = Object.fromEntries(DIFFICULTIES.map((d) => [d, o.diff?.[d] ?? 0])) as Record<Difficulty, number>;
  const top = Math.max(...CATEGORIES.map((c) => completedByCategory[c]));
  return {
    presented: resolved, accepted: o.completed + (o.abandoned ?? 0), completed: o.completed, skipped, timedOut,
    abandoned: o.abandoned ?? 0, resolved,
    completionRate: resolved ? o.completed / resolved : 0,
    skipRate: resolved ? (skipped + timedOut) / resolved : 0,
    completedByCategory, completedByDifficulty,
    longestStreak: 0, points: o.points ?? 0, rank: o.rank ?? null, playerCount: o.playerCount ?? 1,
    favouriteCategory: top > 0 ? CATEGORIES.find((c) => completedByCategory[c] === top)! : null,
  };
}


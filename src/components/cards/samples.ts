import type { Category, PersonaId, PlayerResult, PlayerStats } from '@/engine/types';

const zeroCats = (): Record<Category, number> => ({
  performance: 0, festive: 0, friendship: 0, mischief: 0, creativity: 0, kindness: 0, couples: 0, family: 0,
});

function stats(p: { completed: number; skipped: number; chaos?: number; spicy?: number; cats?: Partial<Record<Category, number>>; streak: number }): PlayerStats {
  const resolved = p.completed + p.skipped;
  const chaos = p.chaos ?? 0;
  const spicy = p.spicy ?? 0;
  const chill = p.completed - chaos - spicy;
  const completedByCategory = { ...zeroCats(), ...p.cats };
  return {
    presented: resolved, accepted: p.completed, completed: p.completed, skipped: p.skipped, timedOut: 0, abandoned: 0,
    resolved, completionRate: resolved ? p.completed / resolved : 0, skipRate: resolved ? p.skipped / resolved : 0,
    completedByCategory, completedByDifficulty: { chill, spicy, chaos },
    longestStreak: p.streak, points: chill * 50 + spicy * 75 + chaos * 100,
    rank: null, playerCount: 1, favouriteCategory: null,
  };
}

const SAMPLE_STATS: Record<PersonaId, PlayerStats> = {
  fearless_legend: stats({ completed: 10, skipped: 0, chaos: 4, spicy: 3, cats: { performance: 4, mischief: 3, festive: 3 }, streak: 10 }),
  professional_chicken: stats({ completed: 2, skipped: 8, cats: { kindness: 2 }, streak: 1 }),
  minister_of_excuses: stats({ completed: 5, skipped: 5, spicy: 1, cats: { creativity: 3, festive: 2 }, streak: 2 }),
  christmas_menace: stats({ completed: 8, skipped: 2, chaos: 5, spicy: 2, cats: { mischief: 5, performance: 3 }, streak: 4 }),
  main_character: stats({ completed: 8, skipped: 2, spicy: 3, chaos: 1, cats: { performance: 4, creativity: 2, festive: 2 }, streak: 5 }),
  group_chat_villain: stats({ completed: 7, skipped: 3, spicy: 2, chaos: 1, cats: { mischief: 3, friendship: 2, festive: 2 }, streak: 3 }),
  santas_favourite: stats({ completed: 9, skipped: 1, spicy: 1, cats: { kindness: 3, festive: 3, family: 2, creativity: 1 }, streak: 6 }),
  detty_champion: stats({ completed: 7, skipped: 3, spicy: 3, chaos: 2, cats: { performance: 2, mischief: 2, friendship: 2, festive: 1 }, streak: 4 }),
  warming_up: stats({ completed: 2, skipped: 1, cats: { festive: 2 }, streak: 2 }),
};

/** Plausible results per persona, for /dev/cards and tests. Not used in real games. */
export function sampleResult(personaId: PersonaId, overrides: Partial<PlayerResult> = {}): PlayerResult {
  return { playerId: 'p1', nickname: 'Tomi', avatar: 'a1', personaId, stats: SAMPLE_STATS[personaId], ...overrides };
}

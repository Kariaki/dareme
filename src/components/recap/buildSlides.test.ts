import { it, expect } from 'vitest';
import { buildSlides } from './buildSlides';
import type { ResultsBundle } from '@/lib/results';
import type { PlayerResult, PlayerStats } from '@/engine/types';
import { CATEGORIES, DIFFICULTIES } from '@/engine/constants';

const zero = <K extends string>(ks: readonly K[]) => Object.fromEntries(ks.map((k) => [k, 0])) as Record<K, number>;

function stats(over: Partial<PlayerStats> = {}): PlayerStats {
  return {
    presented: 5, accepted: 4, completed: 4, skipped: 1, timedOut: 0, abandoned: 0, resolved: 5,
    completionRate: 0.8, skipRate: 0.2,
    completedByCategory: { ...zero(CATEGORIES), performance: 3, festive: 1 },
    completedByDifficulty: { ...zero(DIFFICULTIES), spicy: 4 },
    longestStreak: 3, points: 300, rank: null, playerCount: 1, favouriteCategory: 'performance',
    ...over,
  };
}
const result = (id: string, nickname: string, s: Partial<PlayerStats> = {}): PlayerResult =>
  ({ playerId: id, nickname, avatar: 'crown', personaId: 'detty_champion', stats: stats(s) });

const solo: ResultsBundle = {
  sessionId: 's1', mode: 'solo', config: { mode: 'solo', difficulty: 'spicy', rounds: 5, timer: false },
  meId: 'me', results: [result('me', 'Tomi')], finishedAt: 1,
};

it('solo bundle has no crew slide', () => {
  const kinds = buildSlides(solo).map((s) => s.kind);
  expect(kinds).toEqual(['intro', 'completion', 'category', 'behaviour', 'persona', 'share']);
});

it('multiplayer bundle includes crew slide', () => {
  const room: ResultsBundle = {
    ...solo, mode: 'friends', config: { ...solo.config, mode: 'friends' }, meId: 'b',
    results: [result('a', 'Ada', { points: 500, rank: 1, playerCount: 2, longestStreak: 5 }), result('b', 'Bayo', { rank: 2, playerCount: 2 })],
  };
  const slides = buildSlides(room);
  const crew = slides.find((s) => s.kind === 'crew');
  expect(crew).toMatchObject({ kind: 'crew', rank: 2, playerCount: 2, topScorer: { nickname: 'Ada', points: 500 }, streakLeader: { nickname: 'Ada', value: 5 } });
  expect(slides.map((s) => s.kind).indexOf('crew')).toBeLessThan(slides.map((s) => s.kind).indexOf('persona'));
});

it('zero completed omits category slide', () => {
  const b = { ...solo, results: [result('me', 'Tomi', { completed: 0, completedByCategory: zero(CATEGORIES), favouriteCategory: null, completionRate: 0, skipped: 5, longestStreak: 0 })] };
  expect(buildSlides(b).map((s) => s.kind)).not.toContain('category');
});

it('persona slide is always present', () => {
  for (const b of [solo, { ...solo, results: [result('me', 'Tomi', { resolved: 2, completed: 0 })] }]) {
    const persona = buildSlides(b).find((s) => s.kind === 'persona');
    expect(persona).toMatchObject({ kind: 'persona', personaId: 'detty_champion', title: 'Detty December Champion' });
  }
});

it('completion line uses real numbers and celebrates high rates', () => {
  const c = buildSlides(solo).find((s) => s.kind === 'completion');
  expect(c).toMatchObject({ completed: 4, resolved: 5, line: "Apparently, fear wasn't on your Christmas list." });
});

it('category bars list only completed categories, most first', () => {
  const c = buildSlides(solo).find((s) => s.kind === 'category');
  expect(c).toMatchObject({ favourite: 'performance', bars: [{ category: 'performance', count: 3 }, { category: 'festive', count: 1 }] });
});

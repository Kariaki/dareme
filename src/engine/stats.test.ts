import { it, expect } from 'vitest';
import { applyAction, computeAllResults, computeResult, computeStats, createGame, currentTurn } from '@/engine';
import type { Action, GameConfig, GameState } from './types';

const cfg: GameConfig = { mode: 'friends', difficulty: 'chaos', rounds: 5, timer: false };
function ok(s: GameState, a: Action) {
  const r = applyAction(s, a, 5);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
function game(outcomes: Record<string, ('c' | 's' | 'a')[]>) {
  const ids = Object.keys(outcomes);
  let s = createGame({ id: 'g', config: cfg, host: { id: ids[0], nickname: ids[0], avatar: 'crown' }, seed: 3, now: 0 });
  ids.slice(1).forEach((id) => (s = ok(s, { type: 'JOIN', player: { id, nickname: id, avatar: 'bolt' } })));
  s = ok(s, { type: 'START', by: ids[0] });
  const idx: Record<string, number> = {};
  while (s.status === 'in_progress') {
    const t = currentTurn(s)!;
    const o = outcomes[t.playerId][(idx[t.playerId] = (idx[t.playerId] ?? -1) + 1)] ?? 's';
    s = ok(s, { type: 'REVEAL', by: t.playerId, turnId: t.id });
    if (o === 's') s = ok(s, { type: 'SKIP', by: t.playerId, turnId: t.id });
    else {
      s = ok(s, { type: 'ACCEPT', by: t.playerId, turnId: t.id });
      s = ok(s, { type: o === 'c' ? 'COMPLETE' : 'SKIP', by: t.playerId, turnId: t.id });
    }
  }
  return s;
}

it('counts outcomes and rates', () => {
  const s = game({ a: ['c', 'c', 's', 'a', 'c'], b: ['s', 's', 's', 's', 's'] });
  const st = computeStats(s, 'a');
  expect(st).toMatchObject({ presented: 5, accepted: 4, completed: 3, skipped: 2, timedOut: 0, abandoned: 1, resolved: 5 });
  expect(st.completionRate).toBeCloseTo(0.6);
  expect(st.skipRate).toBeCloseTo(0.4);
  expect(st.longestStreak).toBe(2);
  expect(Object.values(st.completedByCategory).reduce((x, y) => x + y, 0)).toBe(3);
  expect(st.points).toBe(s.tally.a.score);
});

it('ranks players and shares ties', () => {
  const s = game({ a: ['s', 's', 's', 's', 's'], b: ['s', 's', 's', 's', 's'], c: ['c', 's', 's', 's', 's'] });
  const results = computeAllResults(s);
  const rank = Object.fromEntries(results.map((r) => [r.playerId, r.stats.rank]));
  expect(rank).toEqual({ c: 1, a: 2, b: 2 });
  expect(results[0].stats.playerCount).toBe(3);
});

it('solo has no rank and zero-safe rates', () => {
  let s = createGame({ id: 'g', config: { ...cfg, mode: 'solo' }, host: { id: 'me', nickname: 'Me', avatar: 'crown' }, seed: 1, now: 0 });
  const st = computeStats(s, 'me');
  expect(st.rank).toBeNull();
  expect(st.completionRate).toBe(0);
  expect(st.favouriteCategory).toBeNull();
  s = ok(s, { type: 'START', by: 'me' });
  expect(computeResult(s, 'me').personaId).toBe('warming_up');
});

it('stub persona after five resolved', () => {
  const s = game({ a: ['c', 'c', 'c', 'c', 'c'], b: ['c', 'c', 'c', 'c', 'c'] });
  const r = computeResult(s, 'a');
  expect(r.nickname).toBe('a');
  expect(r.personaId).not.toBe('warming_up');
});

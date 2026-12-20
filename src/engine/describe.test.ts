import { describe, it, expect } from 'vitest';
import { describeResult } from './describe';
import { choosePersona } from './persona';
import { fixture } from './__fixtures__/stats';
import { CATEGORIES } from './constants';
import type { PersonaId, PlayerResult, PlayerStats } from './types';

const result = (stats: PlayerStats): PlayerResult => ({ playerId: 'p', nickname: 'Ada', avatar: 'crown', personaId: choosePersona(stats), stats });

const CASES: Record<PersonaId, PlayerStats> = {
  warming_up: fixture({ completed: 2, skipped: 1 }),
  fearless_legend: fixture({ completed: 10, cat: { festive: 10 }, diff: { chaos: 4, chill: 6 }, points: 700 }),
  professional_chicken: fixture({ completed: 1, skipped: 9, cat: { festive: 1 } }),
  minister_of_excuses: fixture({ completed: 6, skipped: 4, cat: { festive: 6 } }),
  christmas_menace: fixture({ completed: 8, skipped: 1, cat: { mischief: 8 }, diff: { chaos: 5, chill: 3 } }),
  main_character: fixture({ completed: 10, skipped: 1, cat: { performance: 3, creativity: 3, kindness: 4 }, diff: { chill: 10 } }),
  group_chat_villain: fixture({ completed: 10, skipped: 1, cat: { mischief: 3, friendship: 3, kindness: 4 }, diff: { chill: 10 } }),
  santas_favourite: fixture({ completed: 10, skipped: 1, cat: { kindness: 2, festive: 2, family: 2, mischief: 4 }, diff: { chill: 10 } }),
  detty_champion: fixture({ completed: 20, skipped: 1, cat: { performance: 4, mischief: 4, kindness: 4, family: 4, couples: 4 }, diff: { chill: 10, spicy: 6, chaos: 4 }, points: 1300, rank: 2, playerCount: 4 }),
};

/** Every number a description may print: real stats only. */
function allowed(s: PlayerStats): Set<string> {
  const c = s.completedByCategory, d = s.completedByDifficulty;
  const nums = [
    s.completed, s.resolved, s.skipped + s.timedOut, s.points, d.chaos, d.spicy + d.chaos, s.rank ?? -1, s.playerCount,
    c.performance + c.creativity, c.mischief + c.friendship, c.kindness + c.festive + c.family, 5, 5 - s.resolved,
    ...CATEGORIES.map((k) => c[k]),
  ];
  return new Set(nums.map(String));
}

describe('describeResult', () => {
  it('covers every persona', () => {
    for (const [id, stats] of Object.entries(CASES)) expect(choosePersona(stats), id).toBe(id);
  });

  it('describeResult uses only real numbers', () => {
    for (const [id, stats] of Object.entries(CASES)) {
      const { description, headline } = describeResult(result(stats));
      expect(description, id).not.toMatch(/%/);
      expect(description.length, id).toBeGreaterThan(10);
      const ok = allowed(stats);
      for (const n of `${description} ${headline.value}`.match(/\d+/g) ?? []) expect(ok.has(n), `${id}: ${n} in "${description}" / ${headline.value}`).toBe(true);
    }
  });

  it('headline stat per persona', () => {
    expect(describeResult(result(CASES.fearless_legend)).headline).toEqual({ value: '10/10', label: 'dares done' });
    expect(describeResult(result(CASES.detty_champion)).headline).toEqual({ value: '20/21', label: 'dares done' });
    expect(describeResult(result(CASES.christmas_menace)).headline).toEqual({ value: '8/9', label: 'dares done' });
    expect(describeResult(result(CASES.professional_chicken)).headline).toEqual({ value: '9', label: 'dares passed' });
    expect(describeResult(result(CASES.minister_of_excuses)).headline).toEqual({ value: '4', label: 'dares passed' });
    expect(describeResult(result(CASES.main_character)).headline).toEqual({ value: '6', label: 'performance and creativity dares' });
    expect(describeResult(result(CASES.group_chat_villain)).headline).toEqual({ value: '6', label: 'mischief and friendship dares' });
    expect(describeResult(result(CASES.santas_favourite)).headline).toEqual({ value: '6', label: 'kind, festive and family dares' });
    expect(describeResult(result(CASES.warming_up)).headline).toEqual({ value: '3/5', label: 'dares to unlock a persona' });
  });

  it('mentions the completed count where the persona is about doing dares', () => {
    for (const id of ['fearless_legend', 'christmas_menace', 'detty_champion'] as const) {
      expect(describeResult(result(CASES[id])).description).toContain(String(CASES[id].completed));
    }
  });

  it('adds the room rank only in multiplayer', () => {
    expect(describeResult(result(CASES.detty_champion)).description).toContain('2 of 4');
    expect(describeResult(result(CASES.fearless_legend)).description).not.toMatch(/of 1\b/);
  });

  it('singular and plural read correctly', () => {
    const one = fixture({ completed: 5, skipped: 1, cat: { mischief: 5 }, diff: { chaos: 1, spicy: 4 } });
    expect(describeResult(result(one)).description).toMatch(/5 of them Spicy or Chaos/);
    expect(describeResult(result(CASES.christmas_menace)).description).toMatch(/5 of them Chaos/);
    const wu = fixture({ completed: 4 });
    expect(describeResult(result(wu)).description).toMatch(/1 more dare\b/);
  });
});

import { describe, it, expect } from 'vitest';
import { choosePersona, computeResult } from './persona';
import { applyAction, createGame, currentTurn } from './machine';
import { nextRng } from './rng';
import { fixture } from './__fixtures__/stats';
import type { Difficulty, GameState, PersonaId, RoundCount } from './types';

// Twenty completed dares that trigger no category rule: 4 of each of five categories.
const flat = { performance: 4, creativity: 0, mischief: 4, friendship: 0, kindness: 4, festive: 0, family: 4, couples: 4 };
const flatDiff = { chill: 10, spicy: 6, chaos: 4 };

describe('choosePersona', () => {
  it('warming up below five resolved', () => {
    expect(choosePersona(fixture({ completed: 4 }))).toBe('warming_up');
    expect(choosePersona(fixture({ completed: 2, skipped: 2 }))).toBe('warming_up');
    expect(choosePersona(fixture({ completed: 5, cat: { festive: 5 }, diff: { chill: 5 } }))).not.toBe('warming_up');
  });

  it('fearless legend when every resolved dare is done', () => {
    expect(choosePersona(fixture({ completed: 5, diff: { chaos: 5 }, cat: { mischief: 5 } }))).toBe('fearless_legend');
    expect(choosePersona(fixture({ completed: 20, skipped: 1, cat: flat, diff: flatDiff }))).not.toBe('fearless_legend');
  });

  it('professional chicken below 30% completion', () => {
    expect(choosePersona(fixture({ completed: 29, skipped: 71 }))).toBe('professional_chicken');
    expect(choosePersona(fixture({ completed: 30, skipped: 70 }))).not.toBe('professional_chicken');
  });

  it('minister of excuses at 40% skips or two abandoned', () => {
    expect(choosePersona(fixture({ completed: 60, skipped: 40, cat: { festive: 15, kindness: 15, performance: 15, mischief: 15 } }))).toBe('minister_of_excuses');
    expect(choosePersona(fixture({ completed: 61, skipped: 39, cat: { festive: 16, kindness: 15, performance: 15, mischief: 15 } }))).not.toBe('minister_of_excuses');
    // abandoned is a rate too: 20% of resolved dares accepted then dropped
    expect(choosePersona(fixture({ completed: 16, skipped: 4, abandoned: 4, cat: flat, diff: flatDiff }))).toBe('minister_of_excuses');
    expect(choosePersona(fixture({ completed: 17, skipped: 3, abandoned: 3, cat: flat, diff: flatDiff }))).not.toBe('minister_of_excuses');
  });

  it('timed-out dares count as skips for the minister', () => {
    expect(choosePersona(fixture({ completed: 6, skipped: 2, timedOut: 2, cat: { festive: 6 } }))).toBe('minister_of_excuses');
  });

  it('christmas menace at half chaos, or 70% spicy+chaos with mischief', () => {
    const base = { completed: 20, skipped: 1, cat: flat };
    expect(choosePersona(fixture({ ...base, diff: { chill: 10, chaos: 10 } }))).toBe('christmas_menace');
    expect(choosePersona(fixture({ ...base, diff: { chill: 11, chaos: 9 } }))).not.toBe('christmas_menace');
    expect(choosePersona(fixture({ ...base, diff: { chill: 6, spicy: 8, chaos: 6 } }))).toBe('christmas_menace');
    expect(choosePersona(fixture({ ...base, diff: { chill: 7, spicy: 7, chaos: 6 } }))).not.toBe('christmas_menace');
    const noMischief = { ...flat, mischief: 0, festive: 4 };
    expect(choosePersona(fixture({ ...base, cat: noMischief, diff: { chill: 6, spicy: 8, chaos: 6 } }))).not.toBe('christmas_menace');
  });

  it('main character at 45% performance + creativity', () => {
    const base = { completed: 20, skipped: 1, diff: flatDiff };
    expect(choosePersona(fixture({ ...base, cat: { performance: 5, creativity: 4, kindness: 4, mischief: 3, couples: 4 } }))).toBe('main_character');
    expect(choosePersona(fixture({ ...base, cat: { performance: 4, creativity: 4, kindness: 4, mischief: 4, couples: 4 } }))).not.toBe('main_character');
  });

  it('group chat villain at 45% mischief + friendship', () => {
    const base = { completed: 20, skipped: 1, diff: flatDiff };
    expect(choosePersona(fixture({ ...base, cat: { mischief: 5, friendship: 4, performance: 4, kindness: 3, couples: 4 } }))).toBe('group_chat_villain');
    expect(choosePersona(fixture({ ...base, cat: { mischief: 4, friendship: 4, performance: 4, kindness: 4, couples: 4 } }))).not.toBe('group_chat_villain');
  });

  it("santa's favourite at 45% kindness + festive + family", () => {
    const base = { completed: 20, skipped: 1, diff: flatDiff };
    expect(choosePersona(fixture({ ...base, cat: { kindness: 3, festive: 3, family: 3, performance: 4, mischief: 3, couples: 4 } }))).toBe('santas_favourite');
    expect(choosePersona(fixture({ ...base, cat: { kindness: 3, festive: 3, family: 2, performance: 4, mischief: 4, couples: 4 } }))).not.toBe('santas_favourite');
  });

  it('detty champion otherwise', () => {
    expect(choosePersona(fixture({ completed: 20, skipped: 1, cat: flat, diff: flatDiff }))).toBe('detty_champion');
  });

  it('priority order breaks ties', () => {
    // matches menace (half chaos) and main character (all performance)
    expect(choosePersona(fixture({ completed: 10, skipped: 1, cat: { performance: 10 }, diff: { chaos: 5, chill: 5 } }))).toBe('christmas_menace');
    // matches legend and menace
    expect(choosePersona(fixture({ completed: 10, cat: { performance: 10 }, diff: { chaos: 10 } }))).toBe('fearless_legend');
    // matches chicken and minister
    expect(choosePersona(fixture({ completed: 1, skipped: 9, abandoned: 3 }))).toBe('professional_chicken');
    // matches main character and villain equally
    expect(choosePersona(fixture({ completed: 20, skipped: 1, cat: { performance: 9, mischief: 9, kindness: 2 }, diff: flatDiff }))).toBe('main_character');
  });

  it('a near-perfect player is never the minister (review I-1)', () => {
    expect(choosePersona(fixture({ completed: 20, skipped: 2, abandoned: 2, cat: flat, diff: flatDiff }))).toBe('detty_champion');
  });

  it('abandoned rule gives the same persona at any length', () => {
    expect(choosePersona(fixture({ completed: 4, skipped: 1, abandoned: 1, cat: { festive: 2, mischief: 2 } }))).toBe('minister_of_excuses');
    expect(choosePersona(fixture({ completed: 16, skipped: 4, abandoned: 4, cat: { festive: 8, mischief: 8 } }))).toBe('minister_of_excuses');
  });

  it('persona depends on rates not length', () => {
    const cases: [number, number][] = [[5, 1], [20, 4]];
    const ids = cases.map(([c, s]) =>
      choosePersona(fixture({ completed: c, skipped: s, cat: { performance: (c * 3) / 5, kindness: (c * 2) / 5 }, diff: { chill: c } })),
    );
    expect(ids[0]).toBe(ids[1]);
    expect(ids[0]).toBe('main_character');
  });

  it('deterministic', () => {
    const st = fixture({ completed: 12, skipped: 3, cat: { festive: 6, mischief: 6 }, diff: { spicy: 12 } });
    expect(new Set(Array.from({ length: 20 }, () => choosePersona(st))).size).toBe(1);
  });
});

/** Seeded solo game: complete each dare with probability p, sometimes accepting before skipping. */
function simulate(seed: number): GameState {
  let r = seed;
  const rand = () => { const n = nextRng(r); r = n.rng; return n.value; };
  const p = 0.1 + 0.9 * rand();
  const rounds = ([5, 10, 20] as RoundCount[])[Math.floor(rand() * 3)];
  const difficulty = (['chill', 'spicy', 'chaos'] as Difficulty[])[Math.floor(rand() * 3)];
  const ok = (st: GameState, a: Parameters<typeof applyAction>[1]) => {
    const res = applyAction(st, a, 1);
    if (!res.ok) throw new Error(res.error);
    return res.state;
  };
  let s = createGame({ id: `g${seed}`, config: { mode: 'solo', difficulty, rounds, timer: false }, host: { id: 'me', nickname: 'Me', avatar: 'crown' }, seed, now: 0 });
  s = ok(s, { type: 'START', by: 'me' });
  while (s.status === 'in_progress') {
    const t = currentTurn(s)!;
    s = ok(s, { type: 'REVEAL', by: 'me', turnId: t.id });
    if (rand() < p) {
      s = ok(s, { type: 'ACCEPT', by: 'me', turnId: t.id });
      s = ok(s, { type: 'COMPLETE', by: 'me', turnId: t.id });
    } else {
      if (rand() < 0.1) s = ok(s, { type: 'ACCEPT', by: 'me', turnId: t.id });
      s = ok(s, { type: 'SKIP', by: 'me', turnId: t.id });
    }
  }
  return s;
}

it('persona spread over random play', () => {
  const counts: Partial<Record<PersonaId, number>> = {};
  const N = 2000;
  for (let seed = 1; seed <= N; seed++) {
    const id = computeResult(simulate(seed), 'me').personaId;
    counts[id] = (counts[id] ?? 0) + 1;
  }
  const expected: PersonaId[] = ['fearless_legend', 'professional_chicken', 'minister_of_excuses', 'christmas_menace', 'main_character', 'group_chat_villain', 'santas_favourite', 'detty_champion'];
  for (const id of expected) expect(counts[id] ?? 0, `${id} ${JSON.stringify(counts)}`).toBeGreaterThan(0);
  for (const [id, n] of Object.entries(counts)) expect(n! / N, `${id} ${JSON.stringify(counts)}`).toBeLessThanOrEqual(0.45);
});

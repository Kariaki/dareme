import { describe, it, expect } from 'vitest';
import { applyAction, createGame, currentTurn } from './machine';
import { pickDare } from './select';
import { DIFFICULTIES, MODES } from './constants';
import { DARES } from '@/content/dares';
import type { Action, Dare, Difficulty, GameConfig, GameState, Mode } from './types';

const byId = new Map(DARES.map((d) => [d.id, d]));

function ok(s: GameState, a: Action, dares?: Dare[]): GameState {
  const r = applyAction(s, a, 1, dares);
  if (!r.ok) throw new Error(`${a.type}: ${r.error}`);
  return r.state;
}

function setup(mode: Mode, difficulty: Difficulty, players: number, seed = 1, rounds: 5 | 10 | 20 = 5): GameState {
  const config: GameConfig = { mode, difficulty, rounds, timer: false };
  let s = createGame({ id: 'g', config, host: { id: 'p0', nickname: 'P0', avatar: 'crown' }, seed, now: 0 });
  for (let i = 1; i < players; i++) s = ok(s, { type: 'JOIN', player: { id: `p${i}`, nickname: `P${i}`, avatar: 'bolt' } });
  return ok(s, { type: 'START', by: 'p0' });
}

/** Play every turn to the end by revealing then skipping. */
function playOut(s: GameState, dares?: Dare[]): GameState {
  while (s.status === 'in_progress') {
    const t = currentTurn(s)!;
    s = ok(s, { type: 'REVEAL', by: t.playerId, turnId: t.id }, dares);
    s = ok(s, { type: 'SKIP', by: t.playerId, turnId: t.id }, dares);
  }
  return s;
}

const revealed = (s: GameState) => s.turns.filter((t) => t.dareId).map((t) => byId.get(t.dareId!)!);

describe('pickDare', () => {
  it('respects mode and difficulty pool', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = playOut(setup('family', 'chill', 3, seed));
      for (const d of revealed(s)) {
        expect(d.modes).toContain('family');
        expect(d.difficulty).toBe('chill');
      }
    }
  });

  it('chaos pool favours chaos', () => {
    const tally: Record<Difficulty, number> = { chill: 0, spicy: 0, chaos: 0 };
    for (let seed = 1; seed <= 3000; seed++) {
      const s = setup('friends', 'chaos', 2, seed);
      tally[byId.get(pickDare(s, 'p0', DARES).dareId)!.difficulty]++;
    }
    expect(tally.chaos).toBeGreaterThan(tally.chill);
    expect(tally.spicy).toBeGreaterThan(0);
    expect(tally.chill).toBeGreaterThan(0);
  });

  it('chaos difficulty leans hardest in every mode (review I-2)', () => {
    const sizes: Record<Mode, number> = { solo: 1, family: 1, couples: 2, friends: 4 };
    for (const mode of MODES) {
      const tally: Record<Difficulty, number> = { chill: 0, spicy: 0, chaos: 0 };
      for (let seed = 1; seed <= 3000; seed++) tally[byId.get(pickDare(setup(mode, 'chaos', sizes[mode], seed), 'p0', DARES).dareId)!.difficulty]++;
      expect(tally.chaos, `${mode} ${JSON.stringify(tally)}`).toBeGreaterThan(tally.spicy);
      expect(tally.spicy, `${mode} ${JSON.stringify(tally)}`).toBeGreaterThan(tally.chill);
    }
  });

  it('spicy pool never serves chaos and chill pool serves only chill', () => {
    for (let seed = 1; seed <= 300; seed++) {
      expect(byId.get(pickDare(setup('friends', 'spicy', 4, seed), 'p0', DARES).dareId)!.difficulty).not.toBe('chaos');
      expect(byId.get(pickDare(setup('solo', 'chill', 1, seed), 'p0', DARES).dareId)!.difficulty).toBe('chill');
    }
  });

  it('no repeat until pool exhausted', () => {
    const tiny: Dare[] = ['performance', 'festive', 'kindness'].map((category, i) => ({
      id: `d00${i + 1}`, text: `t${i}`, category: category as Dare['category'], difficulty: 'chill',
      modes: ['solo'], durationSec: 10, minPlayers: 1, tags: [],
    }));
    const s = playOut(setup('solo', 'chill', 1, 9, 5), tiny);
    const ids = s.turns.map((t) => t.dareId);
    expect(new Set(ids.slice(0, 3)).size).toBe(3); // all three before any repeat
    for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]); // never the same twice running
  });

  it('no repeat in a full solo game', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const ids = playOut(setup('solo', 'chaos', 1, seed, 20)).turns.map((t) => t.dareId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('no repeat per player at max size', () => {
    for (const seed of [1, 2, 3]) {
      const s = playOut(setup('family', 'chill', 10, seed, 20));
      expect(s.turns).toHaveLength(200);
      for (let i = 0; i < 10; i++) {
        const mine = s.turns.filter((t) => t.playerId === `p${i}`).map((t) => t.dareId);
        expect(new Set(mine).size, `p${i}`).toBe(mine.length);
      }
    }
  });

  it('family pool never empty at any setting', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const players of [1, 2, 10]) {
        const s = playOut(setup('family', difficulty, players, 5, 20));
        for (const d of revealed(s)) expect(d.tags).toContain('family_safe');
      }
    }
  });

  it('every mode, difficulty and player count can be played to the end', () => {
    const sizes: Record<Mode, number[]> = { solo: [1], couples: [2], friends: [2, 3, 10], family: [1, 2, 10] };
    for (const mode of MODES)
      for (const difficulty of DIFFICULTIES)
        for (const n of sizes[mode]) {
          const s = playOut(setup(mode, difficulty, n, 11, 20));
          expect(s.status).toBe('completed');
          for (const d of revealed(s)) {
            expect(d.modes).toContain(mode);
            expect(d.minPlayers).toBeLessThanOrEqual(n);
          }
        }
  });

  it('avoids back-to-back category when possible', () => {
    for (const seed of [1, 2, 3, 4]) {
      const ds = revealed(playOut(setup('friends', 'chaos', 4, seed, 20)));
      for (let i = 1; i < ds.length; i++) expect(ds[i].category, `turn ${i}`).not.toBe(ds[i - 1].category);
    }
  });

  it('falls back to a repeat category when it is the only one left', () => {
    const same: Dare[] = [1, 2, 3].map((i) => ({
      id: `d00${i}`, text: `t${i}`, category: 'festive', difficulty: 'chill',
      modes: ['solo'], durationSec: 10, minPlayers: 1, tags: [],
    }));
    expect(playOut(setup('solo', 'chill', 1, 3, 5), same).status).toBe('completed');
  });

  it('deterministic for a seed', () => {
    const a = playOut(setup('friends', 'chaos', 5, 42, 10));
    const b = playOut(setup('friends', 'chaos', 5, 42, 10));
    expect(a.turns.map((t) => t.dareId)).toEqual(b.turns.map((t) => t.dareId));
    const c = playOut(setup('friends', 'chaos', 5, 43, 10));
    expect(c.turns.map((t) => t.dareId)).not.toEqual(a.turns.map((t) => t.dareId));
  });
});

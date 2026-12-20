import { describe, it, expect } from 'vitest';
import { applyAction, createGame, currentTurn } from './machine';
import { GameStateSchema } from './schemas';
import { POINTS } from './constants';
import { DARES } from '@/content/dares';
import type { Action, Dare, GameConfig, GameState } from './types';

const T0 = 1_000_000;
const solo: GameConfig = { mode: 'solo', difficulty: 'chaos', rounds: 5, timer: false };
const friends: GameConfig = { mode: 'friends', difficulty: 'chaos', rounds: 5, timer: false };

function ok(state: GameState, action: Action, dares?: Dare[]): GameState {
  const r = applyAction(state, action, T0 + 1, dares);
  if (!r.ok) throw new Error(`expected ok for ${action.type}, got ${r.error}`);
  return r.state;
}

function newGame(config: GameConfig, players = 1, seed = 7): GameState {
  let s = createGame({ id: 'g1', config, host: { id: 'p0', nickname: 'Host', avatar: 'crown' }, seed, now: T0 });
  for (let i = 1; i < players; i++) s = ok(s, { type: 'JOIN', player: { id: `p${i}`, nickname: `P${i}`, avatar: 'bolt' } });
  return s;
}

/** Resolve the current turn with the given outcome. */
function play(s: GameState, outcome: 'complete' | 'skip', dares?: Dare[]): GameState {
  const t = currentTurn(s)!;
  const by = t.playerId;
  s = ok(s, { type: 'REVEAL', by, turnId: t.id }, dares);
  if (outcome === 'skip') return ok(s, { type: 'SKIP', by, turnId: t.id }, dares);
  s = ok(s, { type: 'ACCEPT', by, turnId: t.id }, dares);
  return ok(s, { type: 'COMPLETE', by, turnId: t.id }, dares);
}

function deepFreeze<T>(o: T): T {
  Object.values(o as object).forEach((v) => v && typeof v === 'object' && deepFreeze(v));
  return Object.freeze(o);
}

describe('engine', () => {
  it('solo game of 5 plays to completion', () => {
    let s = ok(newGame(solo), { type: 'START', by: 'p0' });
    for (let i = 0; i < 5; i++) s = play(s, 'complete');
    expect(s.status).toBe('completed');
    expect(s.turns).toHaveLength(5);
    const expected = s.turns.reduce((sum, t) => sum + POINTS[DARES.find((d) => d.id === t.dareId)!.difficulty], 0);
    expect(s.tally.p0.score).toBe(expected);
  });

  it('rejects action on a stale turn', () => {
    let s = ok(newGame(solo), { type: 'START', by: 'p0' });
    const t = currentTurn(s)!;
    s = ok(s, { type: 'REVEAL', by: 'p0', turnId: t.id });
    s = ok(s, { type: 'ACCEPT', by: 'p0', turnId: t.id });
    s = ok(s, { type: 'COMPLETE', by: 'p0', turnId: t.id });
    expect(applyAction(s, { type: 'COMPLETE', by: 'p0', turnId: t.id }, T0)).toEqual({ ok: false, error: 'stale_turn' });
  });

  it('rejects out-of-turn action', () => {
    const s = ok(newGame(friends, 2), { type: 'START', by: 'p0' });
    const t = currentTurn(s)!;
    expect(t.playerId).toBe('p0');
    expect(applyAction(s, { type: 'REVEAL', by: 'p1', turnId: t.id }, T0)).toEqual({ ok: false, error: 'not_your_turn' });
  });

  it('rejects illegal transition', () => {
    let s = ok(newGame(solo), { type: 'START', by: 'p0' });
    const t = currentTurn(s)!;
    s = ok(s, { type: 'REVEAL', by: 'p0', turnId: t.id });
    expect(applyAction(s, { type: 'COMPLETE', by: 'p0', turnId: t.id }, T0)).toEqual({ ok: false, error: 'invalid_transition' });
  });

  it('skip scores zero and resets streak', () => {
    let s = ok(newGame(solo), { type: 'START', by: 'p0' });
    s = play(s, 'complete');
    s = play(s, 'complete');
    const before = s.tally.p0.score;
    s = play(s, 'skip');
    expect(s.tally.p0.score).toBe(before);
    expect(s.tally.p0.currentStreak).toBe(0);
    expect(s.tally.p0.longestStreak).toBe(2);
    expect(s.turns[2].points).toBe(0);
  });

  it('all skipped game completes', () => {
    let s = ok(newGame(solo), { type: 'START', by: 'p0' });
    for (let i = 0; i < 5; i++) s = play(s, 'skip');
    expect(s.status).toBe('completed');
    expect(s.tally.p0.score).toBe(0);
  });

  it('multiplayer turn order and rounds', () => {
    let s = ok(newGame(friends, 3), { type: 'START', by: 'p0' });
    const order: string[] = [];
    while (s.status === 'in_progress') {
      order.push(currentTurn(s)!.playerId);
      s = play(s, 'skip');
    }
    expect(order).toHaveLength(15);
    expect(order.slice(0, 6)).toEqual(['p0', 'p1', 'p2', 'p0', 'p1', 'p2']);
    expect(s.turns.at(-1)!.round).toBe(5);
  });

  it('room full', () => {
    const full = newGame(friends, 10);
    expect(applyAction(full, { type: 'JOIN', player: { id: 'x', nickname: 'X', avatar: 'a' } }, T0)).toEqual({ ok: false, error: 'room_full' });
    const couple = newGame({ ...friends, mode: 'couples' }, 2);
    expect(applyAction(couple, { type: 'JOIN', player: { id: 'x', nickname: 'X', avatar: 'a' } }, T0)).toEqual({ ok: false, error: 'room_full' });
  });

  it('only host starts and host-skips', () => {
    const s = newGame(friends, 2);
    expect(applyAction(s, { type: 'START', by: 'p1' }, T0)).toEqual({ ok: false, error: 'not_host' });
    const started = ok(s, { type: 'START', by: 'p0' });
    const t = currentTurn(started)!;
    expect(applyAction(started, { type: 'HOST_SKIP', by: 'p1', turnId: t.id }, T0)).toEqual({ ok: false, error: 'not_host' });
    const skipped = ok(started, { type: 'HOST_SKIP', by: 'p0', turnId: t.id });
    expect(skipped.turns[0].status).toBe('timed_out');
  });

  it('transfer host keeps game running', () => {
    let s = ok(newGame(friends, 3), { type: 'START', by: 'p0' });
    s = ok(s, { type: 'LEAVE', by: 'p0' });
    expect(s.hostId).toBe('p1');
    expect(s.status).toBe('in_progress');
    expect(currentTurn(s)!.playerId).toBe('p1');
    expect(s.turns[0].status).toBe('timed_out');
  });

  it('no repeated dare until pool exhausted', () => {
    const fixture: Dare[] = Array.from({ length: 12 }, (_, i) => ({
      id: `d${String(i + 1).padStart(3, '0')}`, text: `Dare ${i}`, category: 'festive', difficulty: 'chill',
      modes: ['solo'], durationSec: 10, minPlayers: 1, tags: [],
    }));
    let s = ok(newGame({ ...solo, difficulty: 'chill', rounds: 10 }), { type: 'START', by: 'p0' }, fixture);
    for (let i = 0; i < 10; i++) s = play(s, 'skip', fixture);
    expect(new Set(s.turns.map((t) => t.dareId)).size).toBe(10);
  });

  it('same seed same game', () => {
    const run = () => {
      let s = ok(newGame(friends, 3, 99), { type: 'START', by: 'p0' });
      for (let i = 0; i < 9; i++) s = play(s, i % 2 ? 'skip' : 'complete');
      return s;
    };
    expect(run()).toEqual(run());
  });

  it('state survives JSON round trip', () => {
    let s = ok(newGame(friends, 2), { type: 'START', by: 'p0' });
    s = play(s, 'complete');
    const copy = GameStateSchema.parse(JSON.parse(JSON.stringify(s)));
    expect(copy).toEqual(s);
    expect(play(copy, 'skip').turns).toHaveLength(3);
  });

  it('does not mutate input', () => {
    const s = deepFreeze(ok(newGame(friends, 2), { type: 'START', by: 'p0' }));
    expect(() => play(s, 'complete')).not.toThrow();
  });

  it('rejects joining after start and rejoins existing ids', () => {
    const s = ok(newGame(friends, 2), { type: 'START', by: 'p0' });
    expect(applyAction(s, { type: 'JOIN', player: { id: 'new', nickname: 'N', avatar: 'a' } }, T0)).toEqual({ ok: false, error: 'not_waiting' });
    const lobby = ok(newGame(friends, 2), { type: 'SET_CONNECTED', playerId: 'p1', connected: false });
    const back = ok(lobby, { type: 'JOIN', player: { id: 'p1', nickname: 'P1', avatar: 'bolt' } });
    expect(back.players).toHaveLength(2);
    expect(back.players[1].connected).toBe(true);
  });

  it('needs two players to start a room', () => {
    expect(applyAction(newGame(friends, 1), { type: 'START', by: 'p0' }, T0)).toEqual({ ok: false, error: 'too_few_players' });
  });

  it('rejects a blank nickname', () => {
    expect(applyAction(newGame(friends), { type: 'JOIN', player: { id: 'x', nickname: '  ', avatar: 'a' } }, T0)).toEqual({ ok: false, error: 'bad_nickname' });
  });

  it('time up from host or player only', () => {
    let s = ok(newGame(friends, 3), { type: 'START', by: 'p0' });
    s = ok(s, { type: 'LEAVE', by: 'p2' });
    let t = currentTurn(s)!;
    s = ok(s, { type: 'REVEAL', by: 'p0', turnId: t.id });
    s = ok(s, { type: 'TIME_UP', by: 'p0', turnId: t.id });
    t = currentTurn(s)!;
    expect(t.playerId).toBe('p1');
    s = ok(s, { type: 'REVEAL', by: 'p1', turnId: t.id });
    expect(applyAction(s, { type: 'TIME_UP', by: 'p2', turnId: t.id }, T0)).toEqual({ ok: false, error: 'unknown_player' });
    expect(ok(s, { type: 'TIME_UP', by: 'p0', turnId: t.id }).turns.at(-2)!.status).toBe('timed_out');
  });

  it('expire ends a waiting or running game', () => {
    expect(ok(newGame(friends, 2), { type: 'EXPIRE' }).status).toBe('expired');
    const done = ok(newGame(solo), { type: 'START', by: 'p0' });
    let s = done;
    for (let i = 0; i < 5; i++) s = play(s, 'skip');
    expect(applyAction(s, { type: 'EXPIRE' }, T0)).toEqual({ ok: false, error: 'invalid_transition' });
  });
});

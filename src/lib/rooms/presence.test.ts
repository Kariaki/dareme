import { it, expect, describe } from 'vitest';
import { applyAction, createGame } from '@/engine';
import { GRACE_MS, HOST_ABSENT_MS, IDLE_SKIP_MS } from '@/engine/constants';
import type { Dare, GameState } from '@/engine/types';
import { MemoryRoomRepo } from './repo';
import { heartbeat, isStalled, reconcilePresence } from './presence';
import { createRoom, joinRoom, type ActResult } from './service';

const T0 = 1_766_000_000_000;

function game(n = 3): GameState {
  let s = createGame({ id: 's1', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, host: { id: 'p0', nickname: 'Host', avatar: 'crown' }, seed: 1, now: T0 });
  for (let i = 1; i < n; i++) {
    const r = applyAction(s, { type: 'JOIN', player: { id: `p${i}`, nickname: `P${i}`, avatar: 'bolt' } }, T0);
    if (!r.ok) throw new Error(r.error);
    s = r.state;
  }
  return s;
}

describe('reconcilePresence', () => {
  it('brief absence keeps player connected', () => {
    const s = game();
    const now = T0 + 90_000;
    expect(reconcilePresence(s, { p0: now, p1: now - 90_000, p2: now }, now)).toEqual([]);
  });

  it('marks disconnected after grace', () => {
    const s = game();
    const now = T0 + 200_000;
    expect(reconcilePresence(s, { p0: now, p1: now - 121_000, p2: now }, now)).toEqual([
      { type: 'SET_CONNECTED', playerId: 'p1', connected: false },
    ]);
  });

  it('marks a returning player connected again', () => {
    const s = game();
    s.players[1].connected = false;
    const now = T0 + 300_000;
    expect(reconcilePresence(s, { p0: now, p1: now, p2: now }, now)).toEqual([{ type: 'SET_CONNECTED', playerId: 'p1', connected: true }]);
  });

  it('absent host is replaced', () => {
    const s = game();
    const now = T0 + 100_000;
    const actions = reconcilePresence(s, { p0: now - (HOST_ABSENT_MS + 1_000), p1: now - 5_000, p2: now }, now);
    expect(actions).toEqual([{ type: 'TRANSFER_HOST', to: 'p1' }]);
  });

  it('skips players who left and picks the lowest joinOrder present', () => {
    const s = game(4);
    s.players[1].left = true;
    const now = T0 + 100_000;
    const actions = reconcilePresence(s, { p0: now - 61_000, p1: now, p2: now, p3: now }, now);
    expect(actions).toEqual([{ type: 'TRANSFER_HOST', to: 'p2' }]);
  });

  it('no transfer when nobody else is connected', () => {
    const s = game();
    const now = T0 + 1_000_000;
    const actions = reconcilePresence(s, { p0: now - 61_000, p1: now - GRACE_MS - 1, p2: now - GRACE_MS - 1 }, now);
    expect(actions.some((a) => a.type === 'TRANSFER_HOST')).toBe(false);
  });

  it('does nothing once the game is over', () => {
    const s = { ...game(), status: 'completed' as const };
    expect(reconcilePresence(s, { p0: 0, p1: 0, p2: 0 }, T0 + 10_000_000)).toEqual([]);
  });
});

describe('heartbeat', () => {
  it('touches, reconciles and saves through compare-and-set', async () => {
    const repo = new MemoryRoomRepo();
    const c = await createRoom(repo, { ownerId: 'oh', name: 'x', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, nickname: 'Host', avatar: 'crown' }, T0);
    if ('error' in c) throw new Error(c.error);
    const j = await joinRoom(repo, { code: c.code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0);
    if (!('playerId' in j)) throw new Error(j.error);
    const later = T0 + HOST_ABSENT_MS + 5_000;
    const res = await heartbeat(repo, { code: c.code, ownerId: 'o2' }, later);
    expect(res.ok && res.state.hostId).toBe(j.playerId);
    expect(await heartbeat(repo, { code: c.code, ownerId: 'stranger' }, later)).toEqual({ ok: false, error: 'unauthorised' });
    expect(await heartbeat(repo, { code: 'ZZZZZZ', ownerId: 'o2' }, later)).toEqual({ ok: false, error: 'not_found' });
  });
});

describe('isStalled', () => {
  const dare: Dare = { id: 'd900', text: 'x', category: 'festive', difficulty: 'chill', modes: ['friends'], durationSec: 30, minPlayers: 1, tags: [] };
  function running(timer: boolean, revealed: boolean): GameState {
    const s = game(2);
    s.config.timer = timer;
    let r = applyAction(s, { type: 'START', by: 'p0' }, T0 + 1_000, [dare]);
    if (!r.ok) throw new Error(r.error);
    if (revealed) {
      r = applyAction(r.state, { type: 'REVEAL', by: 'p0', turnId: '1:p0' }, T0 + 2_000, [dare]);
      if (!r.ok) throw new Error(r.error);
    }
    return r.state;
  }

  it('timer on: stalled once the dare duration has passed since reveal', () => {
    const s = running(true, true);
    expect(isStalled(s, [dare], T0 + 2_000 + 30_000)).toBe(false);
    expect(isStalled(s, [dare], T0 + 2_000 + 30_001)).toBe(true);
  });

  it('timer off: stalled after the idle window', () => {
    const s = running(false, true);
    expect(isStalled(s, [dare], T0 + 2_000 + IDLE_SKIP_MS)).toBe(false);
    expect(isStalled(s, [dare], T0 + 2_000 + IDLE_SKIP_MS + 1)).toBe(true);
  });

  it('awaiting player: measured from the last update', () => {
    const s = running(true, false);
    expect(isStalled(s, [dare], T0 + 1_000 + IDLE_SKIP_MS)).toBe(false);
    expect(isStalled(s, [dare], T0 + 1_000 + IDLE_SKIP_MS + 1)).toBe(true);
  });

  it('honours a shorter idle window (test env)', () => {
    const s = running(false, false);
    expect(isStalled(s, [dare], T0 + 1_000 + 3_001, 3_000)).toBe(true);
  });

  it('never stalled outside a running game', () => {
    expect(isStalled(game(), [dare], T0 + 10_000_000)).toBe(false);
  });
});

describe('review fixes', () => {
  it('host doing their own dare keeps the host role within the grace period', () => {
    let s = game();
    let r = applyAction(s, { type: 'START', by: 'p0' }, T0 + 1_000);
    if (!r.ok) throw new Error(r.error);
    r = applyAction(r.state, { type: 'REVEAL', by: 'p0', turnId: '1:p0' }, T0 + 2_000);
    if (!r.ok) throw new Error(r.error);
    s = r.state;
    const now = T0 + 2_000 + 70_000; // host in WhatsApp for 70 s
    expect(reconcilePresence(s, { p0: T0 + 2_000, p1: now, p2: now }, now)).toEqual([]);
    const later = T0 + 2_000 + GRACE_MS + 1_000;
    expect(reconcilePresence(s, { p0: T0 + 2_000, p1: later, p2: later }, later)).toContainEqual({ type: 'TRANSFER_HOST', to: 'p1' });
  });

  it('presence changes do not reset the idle clock of an awaiting turn', async () => {
    const repo = new MemoryRoomRepo();
    const cfg = { mode: 'friends' as const, difficulty: 'chill' as const, rounds: 5 as const, timer: false };
    const c = await createRoom(repo, { ownerId: 'oh', name: 'x', config: cfg, nickname: 'Host', avatar: 'crown' }, T0);
    if ('error' in c) throw new Error(c.error);
    await joinRoom(repo, { code: c.code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0);
    const { act } = await import('./service');
    const started = await act(repo, { code: c.code, ownerId: 'oh', action: { type: 'START' } }, T0 + 1_000);
    if (!started.ok) throw new Error(started.error);
    // Host's phone dies on their own (awaiting) turn. Bo keeps heartbeating.
    let last: ActResult = started;
    for (let t = T0 + 20_000; t <= T0 + 1_000 + 150_000; t += 20_000) last = await heartbeat(repo, { code: c.code, ownerId: 'o2' }, t);
    if (!last.ok) throw new Error(last.error);
    const s = last.state;
    expect(s.hostId).not.toBe(c.playerId); // host moved to Bo
    expect(s.updatedAt).toBe(T0 + 1_000); // presence changes are not game moves
    // 91 s after the turn began the new host may skip, regardless of presence bumps.
    expect(isStalled(s, [], T0 + 1_000 + IDLE_SKIP_MS + 1_000, IDLE_SKIP_MS)).toBe(true);
    const skip = await act(repo, { code: c.code, ownerId: 'o2', action: { type: 'HOST_SKIP', turnId: s.turns.at(-1)!.id } }, T0 + 1_000 + 150_000);
    expect(skip.ok).toBe(true);
  });

  it('an awaiting turn after the first counts from the previous turn resolving', () => {
    const s = game(2);
    let r = applyAction(s, { type: 'START', by: 'p0' }, T0 + 1_000);
    if (!r.ok) throw new Error(r.error);
    r = applyAction(r.state, { type: 'HOST_SKIP', by: 'p0', turnId: '1:p0' }, T0 + 2_000);
    if (!r.ok) throw new Error(r.error);
    r = applyAction(r.state, { type: 'SET_CONNECTED', playerId: 'p1', connected: false }, T0 + 80_000);
    if (!r.ok) throw new Error(r.error);
    expect(isStalled(r.state, [], T0 + 2_000 + IDLE_SKIP_MS + 1, IDLE_SKIP_MS)).toBe(true);
  });
});

import { it, expect, describe } from 'vitest';
import { applyAction, createGame } from '@/engine';
import { GRACE_MS, HOST_ABSENT_MS, IDLE_SKIP_MS } from '@/engine/constants';
import type { Dare, GameState } from '@/engine/types';
import { MemoryRoomRepo } from './repo';
import { heartbeat, isStalled, reconcilePresence } from './presence';
import { createRoom, joinRoom } from './service';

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

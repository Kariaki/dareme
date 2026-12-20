import { it, expect } from 'vitest';
import { applyAction, createGame, currentTurn } from './machine';
import { pickDare } from './select';
import { sanitiseNickname } from './nickname';
import type { Action, Dare, GameConfig, GameState } from './types';

const cfg: GameConfig = { mode: 'friends', difficulty: 'chaos', rounds: 5, timer: false };
function ok(s: GameState, a: Action, dares?: Dare[]) {
  const r = applyAction(s, a, 9, dares);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
const join = (s: GameState, id: string) => ok(s, { type: 'JOIN', player: { id, nickname: id, avatar: 'bolt' } });
const host = (config: GameConfig) => createGame({ id: 'g', config, host: { id: 'A', nickname: 'A', avatar: 'crown' }, seed: 1, now: 0 });

it('rejoining cannot exceed room capacity', () => {
  let s = join(host({ ...cfg, mode: 'couples' }), 'B');
  s = ok(s, { type: 'LEAVE', by: 'B' });
  s = join(s, 'X');
  expect(applyAction(s, { type: 'JOIN', player: { id: 'B', nickname: 'B', avatar: 'bolt' } }, 9)).toEqual({ ok: false, error: 'room_full' });
});

it('second tap on the final turn is stale, not invalid', () => {
  let s = ok(host({ ...cfg, mode: 'solo', rounds: 5 }), { type: 'START', by: 'A' });
  let last = currentTurn(s)!;
  while (s.status === 'in_progress') {
    last = currentTurn(s)!;
    s = ok(s, { type: 'REVEAL', by: 'A', turnId: last.id });
    s = ok(s, { type: 'SKIP', by: 'A', turnId: last.id });
  }
  expect(applyAction(s, { type: 'SKIP', by: 'A', turnId: last.id }, 9)).toEqual({ ok: false, error: 'stale_turn' });
});

it('host passes to a connected player before a disconnected one', () => {
  let s = join(join(host(cfg), 'B'), 'C');
  s = ok(s, { type: 'SET_CONNECTED', playerId: 'B', connected: false });
  s = ok(s, { type: 'LEAVE', by: 'A' });
  expect(s.hostId).toBe('C');
});

it('selection never leaves the game mode, even when the pool is empty', () => {
  const dares: Dare[] = [
    { id: 'd001', text: 'family chill', category: 'family', difficulty: 'chill', modes: ['family'], durationSec: 10, minPlayers: 1, tags: ['family_safe'] },
    { id: 'd002', text: 'friends chaos', category: 'mischief', difficulty: 'chaos', modes: ['friends'], durationSec: 10, minPlayers: 1, tags: [] },
  ];
  // Family + chill pool has one dare; play it, then ask again: must still be family.
  const s = createGame({ id: 'g', config: { mode: 'family', difficulty: 'chill', rounds: 5, timer: false }, host: { id: 'A', nickname: 'A', avatar: 'a' }, seed: 1, now: 0 });
  const noFamilyChill = dares.filter((d) => d.id !== 'd001').concat({ ...dares[0], id: 'd003', difficulty: 'chaos' });
  expect(pickDare(s, 'A', noFamilyChill).dareId).toBe('d003'); // relaxes difficulty, keeps mode
  expect(() => pickDare(s, 'A', [dares[1]])).toThrow(/no dares/i);
});

it('rejects invisible and stacked-accent nicknames', () => {
  expect(sanitiseNickname('\u{E0041}\u{E0042}\u061C')).toBeNull();
  const zalgo = sanitiseNickname('a' + '\u0301'.repeat(19))!;
  expect(zalgo).toBe('a\u0301\u0301');
});

it('keeps emoji joined with ZWJ intact', () => {
  expect(sanitiseNickname('Tomi 👨‍👩‍👧')).toBe('Tomi 👨‍👩‍👧');
});

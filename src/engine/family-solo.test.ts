import { it, expect } from 'vitest';
import { applyAction, createGame } from './machine';

// Design §6: Family runs in a room or solo ("Just me" → /play/solo?mode=family).
it('family can start with one player (solo family)', () => {
  const s = createGame({ id: 'g', config: { mode: 'family', difficulty: 'chill', rounds: 5, timer: false }, host: { id: 'a', nickname: 'A', avatar: 'crown' }, seed: 1, now: 0 });
  const r = applyAction(s, { type: 'START', by: 'a' }, 1);
  expect(r.ok && r.state.status).toBe('in_progress');
});

it('friends still need two players to start', () => {
  const s = createGame({ id: 'g', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, host: { id: 'a', nickname: 'A', avatar: 'crown' }, seed: 1, now: 0 });
  expect(applyAction(s, { type: 'START', by: 'a' }, 1)).toEqual({ ok: false, error: 'too_few_players' });
});

import { it, expect, vi, beforeEach } from 'vitest';
import { act, createRoom, joinRoom } from '@/lib/rooms/service';
import { ctx, get, testRoom } from '@/lib/rooms/testing';

vi.mock('@/lib/rooms/supabaseRepo', async () => (await import('@/lib/rooms/testing')).supabaseRepoMock);
vi.mock('@/lib/auth/getCaller', async () => (await import('@/lib/rooms/testing')).getCallerMock);
const { GET } = await import('./route');

let code = '';
let sessionId = '';
let hostId = '';
beforeEach(async () => {
  testRoom.reset();
  const c = await createRoom(testRoom.repo, { ownerId: 'o1', name: 'Crew', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, nickname: 'Ada', avatar: 'crown' }, Date.now());
  if ('error' in c) throw new Error(c.error);
  code = c.code;
  hostId = c.playerId;
  await joinRoom(testRoom.repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, Date.now());
  sessionId = (await testRoom.repo.getByCode(code))!.sessionId;
});
const call = (id = sessionId) => GET(get(`/api/results/${id}`), ctx({ sessionId: id }));

async function finish() {
  let res = await act(testRoom.repo, { code, ownerId: 'o1', action: { type: 'START' } }, Date.now());
  while (res.ok && res.state.status === 'in_progress') {
    const turn = res.state.turns.at(-1)!;
    res = await act(testRoom.repo, { code, ownerId: 'o1', action: { type: 'HOST_SKIP', turnId: turn.id } }, Date.now());
  }
}

it('401 without a session, 404 unknown, 403 non-member, 409 before the end', async () => {
  expect((await call()).status).toBe(401);
  testRoom.ownerId = 'o1';
  expect((await call('nope')).status).toBe(404);
  expect((await call()).status).toBe(409);
  testRoom.ownerId = 'o9';
  expect((await call()).status).toBe(403);
});

it('returns the results bundle to members', async () => {
  await finish();
  testRoom.ownerId = 'o1';
  const res = await call();
  expect(res.status).toBe(200);
  const json = await res.json();
  expect(json).toMatchObject({ sessionId, mode: 'friends', meId: hostId });
  expect(json.results).toHaveLength(2);
  expect(typeof json.finishedAt).toBe('number');
});

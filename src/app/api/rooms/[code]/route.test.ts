import { it, expect, vi, beforeEach } from 'vitest';
import { createRoom, joinRoom, act } from '@/lib/rooms/service';
import { ctx, get, testRoom } from '@/lib/rooms/testing';
import { ROOM_TTL_MS } from '@/engine/constants';

vi.mock('@/lib/rooms/supabaseRepo', async () => (await import('@/lib/rooms/testing')).supabaseRepoMock);
vi.mock('@/lib/auth/getCaller', async () => (await import('@/lib/rooms/testing')).getCallerMock);
const { GET } = await import('./route');

let code = '';
let hostId = '';
beforeEach(async () => {
  testRoom.reset();
  const c = await createRoom(testRoom.repo, { ownerId: 'o1', name: 'Crew', config: { mode: 'couples', difficulty: 'chill', rounds: 5, timer: false }, nickname: 'Ada', avatar: 'crown' }, Date.now());
  if ('error' in c) throw new Error(c.error);
  code = c.code;
  hostId = c.playerId;
});
const call = (c = code) => GET(get(`/api/rooms/${c}`), ctx({ code: c }));

it('401 without a session', async () => {
  expect((await call()).status).toBe(401);
});

it('returns the state to members', async () => {
  testRoom.ownerId = 'o1';
  const res = await call(code.toLowerCase());
  expect(res.status).toBe(200);
  const json = await res.json();
  expect(json).toMatchObject({ code, name: 'Crew', meId: hostId, version: 0 });
  expect(json.state.players).toHaveLength(1);
  expect(typeof json.now).toBe('number');
});

it('403 with canJoin for non-members', async () => {
  testRoom.ownerId = 'o2';
  const res = await call();
  expect(res.status).toBe(403);
  expect(await res.json()).toMatchObject({ error: 'unauthorised', canJoin: true, name: 'Crew', mode: 'couples' });
  await joinRoom(testRoom.repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, Date.now());
  testRoom.ownerId = 'o3';
  expect(await (await call()).json()).toMatchObject({ canJoin: false, reason: 'room_full' });
  testRoom.ownerId = 'o1';
  await act(testRoom.repo, { code, ownerId: 'o1', action: { type: 'START' } }, Date.now());
  testRoom.ownerId = 'o3';
  expect(await (await call()).json()).toMatchObject({ canJoin: false, reason: 'in_progress' });
});

it('404 for unknown or malformed codes, 410 when expired', async () => {
  testRoom.ownerId = 'o1';
  expect((await call('ZZZZZZ')).status).toBe(404);
  expect((await call('0O1I!!')).status).toBe(404);
  vi.useFakeTimers({ now: Date.now() + ROOM_TTL_MS + 60_000, toFake: ['Date'] });
  try {
    expect((await call()).status).toBe(410);
  } finally {
    vi.useRealTimers();
  }
});

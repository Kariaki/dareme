import { it, expect, vi, beforeEach } from 'vitest';
import { createRoom } from '@/lib/rooms/service';
import { ctx, post, testRoom } from '@/lib/rooms/testing';

vi.mock('@/lib/rooms/supabaseRepo', async () => (await import('@/lib/rooms/testing')).supabaseRepoMock);
vi.mock('@/lib/auth/getCaller', async () => (await import('@/lib/rooms/testing')).getCallerMock);
const { POST } = await import('./route');

let code = '';
beforeEach(async () => {
  testRoom.reset();
  const c = await createRoom(testRoom.repo, { ownerId: 'o1', name: 'Crew', config: { mode: 'couples', difficulty: 'chill', rounds: 5, timer: false }, nickname: 'Ada', avatar: 'crown' }, Date.now());
  if ('error' in c) throw new Error(c.error);
  code = c.code;
});
const join = (body: unknown, c = code) => POST(post(`/api/rooms/${c}/join`, body), ctx({ code: c }));

it('401 without a session', async () => {
  expect((await join({ nickname: 'Bo', avatar: 'bolt' })).status).toBe(401);
});

it('joins, then 409 room_full, 404 unknown, 400 bad nickname', async () => {
  testRoom.ownerId = 'o2';
  expect((await join({ nickname: '   ', avatar: 'bolt' })).status).toBe(400);
  const ok = await join({ nickname: 'Bo', avatar: 'bolt' });
  expect(ok.status).toBe(200);
  expect(await ok.json()).toHaveProperty('playerId');
  testRoom.ownerId = 'o3';
  const full = await join({ nickname: 'Cy', avatar: 'bolt' });
  expect(full.status).toBe(409);
  expect(await full.json()).toEqual({ error: 'room_full' });
  expect((await join({ nickname: 'Cy', avatar: 'bolt' }, 'ZZZZZZ')).status).toBe(404);
});

import { it, expect, vi, beforeEach } from 'vitest';
import { createRoom } from '@/lib/rooms/service';
import { ctx, post, testRoom } from '@/lib/rooms/testing';

vi.mock('@/lib/rooms/supabaseRepo', async () => (await import('@/lib/rooms/testing')).supabaseRepoMock);
vi.mock('@/lib/auth/getCaller', async () => (await import('@/lib/rooms/testing')).getCallerMock);
const { POST } = await import('./route');

let code = '';
beforeEach(async () => {
  testRoom.reset();
  const c = await createRoom(testRoom.repo, { ownerId: 'o1', name: 'Crew', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, nickname: 'Ada', avatar: 'crown' }, Date.now());
  if ('error' in c) throw new Error(c.error);
  code = c.code;
});
const beat = () => POST(post(`/api/rooms/${code}/heartbeat`), ctx({ code }));

it('401 without a session, 403 for non-members, 200 with state for members', async () => {
  expect((await beat()).status).toBe(401);
  testRoom.ownerId = 'o9';
  expect((await beat()).status).toBe(403);
  testRoom.ownerId = 'o1';
  const res = await beat();
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ version: 0, state: { status: 'waiting' } });
});

import { it, expect, vi, beforeEach } from 'vitest';
import { createRoom, joinRoom } from '@/lib/rooms/service';
import { ctx, post, testRoom } from '@/lib/rooms/testing';

vi.mock('@/lib/rooms/supabaseRepo', async () => (await import('@/lib/rooms/testing')).supabaseRepoMock);
vi.mock('@/lib/auth/getCaller', async () => (await import('@/lib/rooms/testing')).getCallerMock);
const { POST } = await import('./route');

let code = '';
let hostId = '';
beforeEach(async () => {
  testRoom.reset();
  const c = await createRoom(testRoom.repo, { ownerId: 'o1', name: 'Crew', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, nickname: 'Ada', avatar: 'crown' }, Date.now());
  if ('error' in c) throw new Error(c.error);
  code = c.code;
  hostId = c.playerId;
  await joinRoom(testRoom.repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, Date.now());
});
const send = (body: unknown) => POST(post(`/api/rooms/${code}/action`, body), ctx({ code }));

it('401 without a session', async () => {
  expect((await send({ type: 'START' })).status).toBe(401);
});

it('rejects server-internal actions from the body', async () => {
  testRoom.ownerId = 'o1';
  for (const type of ['JOIN', 'SET_CONNECTED', 'TRANSFER_HOST', 'EXPIRE']) expect((await send({ type, to: 'x' })).status).toBe(400);
});

it('ignores a client-sent by and maps engine errors', async () => {
  testRoom.ownerId = 'o2';
  const forged = await send({ type: 'START', by: hostId });
  expect(forged.status).toBe(403);
  expect(await forged.json()).toEqual({ error: 'not_host' });
  testRoom.ownerId = 'o1';
  const ok = await send({ type: 'START' });
  expect(ok.status).toBe(200);
  const json = await ok.json();
  expect(json.version).toBe(2);
  expect(json.state.status).toBe('in_progress');
  const stale = await send({ type: 'REVEAL', turnId: '9:nobody' });
  expect(stale.status).toBe(409);
  expect(await stale.json()).toEqual({ error: 'stale_turn' });
});

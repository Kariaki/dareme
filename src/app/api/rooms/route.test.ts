import { it, expect, vi, beforeEach } from 'vitest';
import { testRoom, post } from '@/lib/rooms/testing';
import { statusFor } from '@/lib/rooms/http';

vi.mock('@/lib/rooms/supabaseRepo', async () => (await import('@/lib/rooms/testing')).supabaseRepoMock);
vi.mock('@/lib/auth/getCaller', async () => (await import('@/lib/rooms/testing')).getCallerMock);
const { POST } = await import('./route');

const body = { name: 'Detty Crew', config: { mode: 'friends', difficulty: 'spicy', rounds: 5, timer: false }, nickname: 'Ada', avatar: 'crown' };
beforeEach(() => testRoom.reset());

it('401 without a session', async () => {
  expect((await POST(post('/api/rooms', body))).status).toBe(401);
});

it('creates a room for the caller', async () => {
  testRoom.ownerId = 'o1';
  const res = await POST(post('/api/rooms', body));
  expect(res.status).toBe(201);
  const json = await res.json();
  expect(json.code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  expect(await testRoom.repo.getByCode(json.code)).not.toBeNull();
});

it('400 on a bad body, solo mode or unknown avatar', async () => {
  testRoom.ownerId = 'o1';
  expect((await POST(post('/api/rooms', { ...body, config: { ...body.config, rounds: 7 } }))).status).toBe(400);
  expect((await POST(post('/api/rooms', { ...body, config: { ...body.config, mode: 'solo' } }))).status).toBe(409);
  expect((await POST(post('/api/rooms', { ...body, avatar: 'nope' }))).status).toBe(400);
  expect((await POST(new Request('http://test/api/rooms', { method: 'POST', body: '{' }))).status).toBe(400);
});

it('maps room errors to status codes', () => {
  expect(statusFor('not_found')).toBe(404);
  expect(statusFor('expired')).toBe(410);
  for (const e of ['room_full', 'in_progress', 'stale_turn', 'invalid_transition'] as const) expect(statusFor(e)).toBe(409);
  for (const e of ['not_host', 'not_your_turn', 'unauthorised'] as const) expect(statusFor(e)).toBe(403);
  expect(statusFor('bad_nickname')).toBe(400);
  expect(statusFor('too_few_players')).toBe(400);
});

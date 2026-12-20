import { it, expect, vi, beforeEach } from 'vitest';
import { CHALLENGE_TTL_MS } from '@/engine/constants';

vi.mock('server-only', () => ({}));
const insert = vi.fn();
let resultRow: Record<string, unknown> | null = null;
vi.mock('@/lib/supabase/admin', () => ({
  hasSupabaseAdmin: () => true,
  createAdminClient: () => ({
    from: (table: string) =>
      table === 'shared_challenges'
        ? { insert: (r: unknown) => { insert(r); return { select: () => ({ single: async () => ({ data: { id: 'c1d2e3f4-0000-4000-8000-000000000001' }, error: null }) }) }; } }
        : { select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: resultRow, error: null }) }) }) }) },
  }),
}));
let uid: string | null = 'owner-1';
vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => ({ auth: { getUser: async () => ({ data: { user: uid ? { id: uid } : null } }) } }),
}));

process.env.NEXT_PUBLIC_SITE_URL = 'https://dareme.app';
const { POST } = await import('./route');

let ip = 0;
const post = (body: unknown, from = `10.0.0.${++ip}`) =>
  POST(new Request('http://x/api/challenges', { method: 'POST', body: JSON.stringify(body), headers: { 'x-forwarded-for': from } }));
const solo = {
  source: 'solo', nickname: '  Tomi ', personaId: 'christmas_menace', completed: 8, total: 10, points: 700,
  config: { mode: 'solo', difficulty: 'spicy', rounds: 10, timer: false },
};

beforeEach(() => {
  insert.mockClear();
  uid = 'owner-1';
});

it('rejects impossible solo numbers', async () => {
  expect((await post({ ...solo, completed: 11, total: 10 })).status).toBe(400);
  expect((await post({ ...solo, total: 21, completed: 8 })).status).toBe(400);
  expect((await post({ ...solo, points: 801 })).status).toBe(400); // more than 100 per completed dare
  expect((await post({ ...solo, points: 350 })).status).toBe(400); // less than 50 per completed dare
  expect((await post({ ...solo, completed: -1 })).status).toBe(400);
  expect((await post({ ...solo, nickname: '\u200B  ' })).status).toBe(400);
  expect((await post({ ...solo, personaId: 'admin' })).status).toBe(400);
  expect(insert).not.toHaveBeenCalled();
});

it('creates a challenge with 30-day expiry', async () => {
  const before = Date.now();
  const res = await post(solo);
  expect(res.status).toBe(201);
  expect(await res.json()).toEqual({ id: 'c1d2e3f4-0000-4000-8000-000000000001', url: 'https://dareme.app/challenge/c1d2e3f4-0000-4000-8000-000000000001' });
  const row = insert.mock.calls[0][0];
  expect(row).toMatchObject({ public_nickname: 'Tomi', persona_id: 'christmas_menace', completed: 8, total: 10, points: 700, config: solo.config });
  const expires = Date.parse(row.expires_at);
  expect(expires - before).toBeGreaterThanOrEqual(CHALLENGE_TTL_MS - 1000);
  expect(expires - Date.now()).toBeLessThanOrEqual(CHALLENGE_TTL_MS + 1000);
});

it('rate limits after 10 per minute', async () => {
  for (let i = 0; i < 10; i++) expect((await post(solo, '9.9.9.9')).status).toBe(201);
  expect((await post(solo, '9.9.9.9')).status).toBe(429);
  expect((await post(solo, '9.9.9.8')).status).toBe(201);
});

it('room source reads the stored result, not the request', async () => {
  resultRow = {
    persona_id: 'fearless_legend',
    stats: { completed: 5, resolved: 5, points: 400 },
    players: { nickname: 'Ada', owner_id: 'owner-1' },
    game_sessions: { state: { config: { mode: 'friends', difficulty: 'chaos', rounds: 5, timer: false } } },
  };
  const res = await post({ source: 'room', sessionId: 's1', playerId: 'p1', points: 99999 });
  expect(res.status).toBe(201);
  expect(insert.mock.calls[0][0]).toMatchObject({ public_nickname: 'Ada', persona_id: 'fearless_legend', completed: 5, total: 5, points: 400, result_ref: 's1:p1' });
});

it('room source refuses a result that belongs to someone else', async () => {
  uid = 'someone-else';
  expect((await post({ source: 'room', sessionId: 's1', playerId: 'p1' })).status).toBe(403);
  expect(insert).not.toHaveBeenCalled();
});

it('room source with no stored result is 404', async () => {
  resultRow = null;
  expect((await post({ source: 'room', sessionId: 's1', playerId: 'p1' })).status).toBe(404);
});

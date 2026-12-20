import { it, expect, vi, beforeEach } from 'vitest';

const insert = vi.fn(async () => ({ error: null }));
vi.mock('@/lib/supabase/admin', () => ({
  hasSupabaseAdmin: () => process.env.SUPABASE_SERVICE_ROLE_KEY === 'set',
  createAdminClient: () => ({ from: () => ({ insert }) }),
}));

const { POST } = await import('./route');
const post = (body: unknown) => POST(new Request('http://x/api/events', { method: 'POST', body: JSON.stringify(body) }));
const ev = { name: 'solo_started', anonId: 'a1', at: 1, props: { rounds: 5 } };

beforeEach(() => {
  insert.mockClear();
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'set';
});

it('stores valid events', async () => {
  expect((await post([ev])).status).toBe(204);
  expect(insert).toHaveBeenCalledWith([{ name: 'solo_started', anon_id: 'a1', session_ref: null, props: { rounds: 5 } }]);
});

it('rejects unknown event names and oversized batches', async () => {
  expect((await post([{ ...ev, name: 'hacked' }])).status).toBe(400);
  expect((await post(Array(51).fill(ev))).status).toBe(400);
  expect(insert).not.toHaveBeenCalled();
});

it('is a silent no-op without Supabase configured', async () => {
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  expect((await post([ev])).status).toBe(204);
  expect(insert).not.toHaveBeenCalled();
});

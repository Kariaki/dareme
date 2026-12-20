import { it, expect, vi, beforeEach } from 'vitest';

vi.mock('server-only', () => ({}));
let row: Record<string, unknown> | null = null;
const eq = vi.fn(() => ({ maybeSingle: async () => ({ data: row, error: null }) }));
vi.mock('@/lib/supabase/admin', () => ({
  hasSupabaseAdmin: () => true,
  createAdminClient: () => ({ from: () => ({ select: () => ({ eq }) }) }),
}));

const { getChallenge } = await import('./challenges');
const ID = '0b7c2f8e-3c2a-4f61-9d7e-1a2b3c4d5e6f';
const NOW = Date.parse('2026-12-24T12:00:00Z');
const base = {
  id: ID, public_nickname: 'Tomi', persona_id: 'christmas_menace', completed: 8, total: 10, points: 700,
  config: { mode: 'solo', difficulty: 'spicy', rounds: 10, timer: false },
};

beforeEach(() => {
  eq.mockClear();
});

it('returns only public fields for a live challenge', async () => {
  row = { ...base, expires_at: '2027-01-20T00:00:00Z' };
  expect(await getChallenge(ID, NOW)).toEqual({
    id: ID, nickname: 'Tomi', personaId: 'christmas_menace', completed: 8, total: 10, points: 700, config: base.config,
  });
});

it('expired challenge shows recovery (null)', async () => {
  row = { ...base, expires_at: '2026-12-01T00:00:00Z' };
  expect(await getChallenge(ID, NOW)).toBeNull();
});

it('unknown challenge is null', async () => {
  row = null;
  expect(await getChallenge(ID, NOW)).toBeNull();
});

it('a malformed id never reaches the database', async () => {
  expect(await getChallenge('not-a-uuid', NOW)).toBeNull();
  expect(eq).not.toHaveBeenCalled();
});

it('a row with an unknown persona or bad config is treated as missing', async () => {
  row = { ...base, persona_id: 'hacker', expires_at: '2027-01-20T00:00:00Z' };
  expect(await getChallenge(ID, NOW)).toBeNull();
});

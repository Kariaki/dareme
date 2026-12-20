import { it, expect, vi, beforeEach } from 'vitest';

const getClaims = vi.fn();
const getUser = vi.fn();
const verifyClaims = vi.fn();
vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => ({ auth: { getClaims } }),
}));
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({ auth: { getUser, getClaims: verifyClaims } }),
}));

const { getCaller } = await import('./getCaller');

beforeEach(() => {
  getClaims.mockReset();
  getUser.mockReset();
  verifyClaims.mockReset();
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://sb';
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon';
});

it('getCaller returns null without a session', async () => {
  getClaims.mockResolvedValue({ data: null, error: null });
  expect(await getCaller(new Request('http://x/api/rooms'))).toBeNull();
});

it('returns the auth uid from the cookie session', async () => {
  getClaims.mockResolvedValue({ data: { claims: { sub: 'u-1' } }, error: null });
  expect(await getCaller(new Request('http://x/api/rooms'))).toEqual({ ownerId: 'u-1' });
});

it('accepts a bearer token verified locally against the JWKS, without a call per request to the auth server', async () => {
  verifyClaims.mockResolvedValue({ data: { claims: { sub: 'u-2' } }, error: null });
  const req = new Request('http://x/api/rooms', { headers: { authorization: 'Bearer tok' } });
  expect(await getCaller(req)).toEqual({ ownerId: 'u-2' });
  expect(verifyClaims).toHaveBeenCalledWith('tok');
  expect(getUser).not.toHaveBeenCalled();
  expect(getClaims).not.toHaveBeenCalled();
});

it('returns null for a bad bearer token', async () => {
  verifyClaims.mockResolvedValue({ data: null, error: { message: 'bad jwt' } });
  const req = new Request('http://x/api/rooms', { headers: { authorization: 'Bearer nope' } });
  expect(await getCaller(req)).toBeNull();
});

it('returns null when auth is not configured', async () => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  expect(await getCaller(new Request('http://x/api/rooms'))).toBeNull();
});

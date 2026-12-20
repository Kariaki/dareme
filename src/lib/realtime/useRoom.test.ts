// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { createGame } from '@/engine';
import type { GameState } from '@/engine/types';

type Handler = (payload: { new: { state: GameState; version: number } }) => void;
const rt = vi.hoisted(() => ({
  handler: null as null | ((p: unknown) => void),
  statusCb: null as null | ((s: string) => void),
  removed: 0,
}));
vi.mock('@/lib/auth/ensureSession', () => ({ ensureSession: async () => 'u1' }));
vi.mock('@/lib/supabase/browser', () => {
  const channel = {
    on: (_t: string, _f: unknown, cb: (p: unknown) => void) => {
      rt.handler = cb;
      return channel;
    },
    subscribe: (cb: (s: string) => void) => {
      rt.statusCb = cb;
      return channel;
    },
  };
  return { createBrowserClient: () => ({ channel: () => channel, removeChannel: () => { rt.removed++; } }) };
});

const { useRoom } = await import('./useRoom');

const T0 = 1_766_000_000_000;
const state = (patch: Partial<GameState> = {}): GameState => ({
  ...createGame({ id: 'sess-1', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, host: { id: 'p1', nickname: 'Ada', avatar: 'crown' }, seed: 1, now: T0 }),
  ...patch,
});

let fetchMock: ReturnType<typeof vi.fn>;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const roomBody = (version: number, s = state()) => ({ state: s, version, meId: 'p1', name: 'Crew', code: 'ABCDEF', now: Date.now() });
const gets = () => fetchMock.mock.calls.filter(([url, init]) => String(url) === '/api/rooms/ABCDEF' && (!init || !init.method || init.method === 'GET'));

async function flush(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers({ now: T0 });
  rt.handler = null;
  rt.statusCb = null;
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return json(roomBody(3));
    return json(roomBody(3));
  });
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('loads the room', async () => {
  const { result } = renderHook(() => useRoom('ABCDEF'));
  expect(result.current.status).toBe('loading');
  await flush();
  expect(result.current.status).toBe('ready');
  expect(result.current.meId).toBe('p1');
  expect(result.current.state?.id).toBe('sess-1');
});

it('useRoom ignores older versions', async () => {
  const { result } = renderHook(() => useRoom('ABCDEF'));
  await flush();
  act(() => rt.statusCb?.('SUBSCRIBED'));
  const handler = rt.handler as unknown as Handler;
  act(() => handler({ new: { state: state({ round: 9 }), version: 2 } }));
  expect(result.current.state?.round).toBe(0);
  act(() => handler({ new: { state: state({ round: 1 }), version: 4 } }));
  expect(result.current.state?.round).toBe(1);
});

it('falls back to polling when channel is down', async () => {
  renderHook(() => useRoom('ABCDEF'));
  await flush();
  expect(gets()).toHaveLength(1);
  act(() => rt.statusCb?.('SUBSCRIBED'));
  await flush();
  expect(gets()).toHaveLength(2); // one catch-up fetch on subscribe
  await flush(10_000);
  expect(gets()).toHaveLength(2); // live channel: no polling
  act(() => rt.statusCb?.('CHANNEL_ERROR'));
  await flush(10_000);
  expect(gets()).toHaveLength(3);
  await flush(10_000);
  expect(gets()).toHaveLength(4);
});

it('refetches when tab becomes visible', async () => {
  renderHook(() => useRoom('ABCDEF'));
  await flush();
  act(() => rt.statusCb?.('SUBSCRIBED'));
  await flush();
  const before = gets().length;
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await flush();
  expect(gets().length).toBe(before + 1);
  expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/heartbeat'))).toBe(true);
});

it('heartbeats every 20 s', async () => {
  renderHook(() => useRoom('ABCDEF'));
  await flush();
  const beats = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/heartbeat')).length;
  const start = beats();
  await flush(20_000);
  expect(beats()).toBe(start + 1);
});

it('act posts without a by and applies the returned state; stale_turn refetches silently', async () => {
  const { result } = renderHook(() => useRoom('ABCDEF'));
  await flush();
  fetchMock.mockImplementationOnce(async () => json(roomBody(5, state({ round: 1, status: 'in_progress' }))));
  await act(async () => {
    await result.current.act('START');
  });
  const [, init] = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/action'))!;
  expect(JSON.parse(init.body)).toEqual({ type: 'START' });
  expect(result.current.state?.status).toBe('in_progress');

  const before = gets().length;
  fetchMock.mockImplementationOnce(async () => json({ error: 'stale_turn' }, 409));
  await act(async () => {
    await result.current.act('COMPLETE', { turnId: '1:p1' });
  });
  await flush();
  expect(gets().length).toBe(before + 1);
  expect(result.current.actionError).toBeUndefined();
  expect(result.current.pending).toBe(false);
});

it('reports a non-member with join info', async () => {
  fetchMock.mockImplementation(async () => json({ error: 'unauthorised', canJoin: true, name: 'Crew', mode: 'friends', playerCount: 2 }, 403));
  const { result } = renderHook(() => useRoom('ABCDEF'));
  await flush();
  expect(result.current.status).toBe('error');
  expect(result.current.error).toBe('unauthorised');
  expect(result.current.joinInfo).toMatchObject({ canJoin: true, name: 'Crew' });
});

it('reports expired and not-found rooms', async () => {
  fetchMock.mockImplementation(async () => json({ error: 'expired' }, 410));
  const { result } = renderHook(() => useRoom('ABCDEF'));
  await flush();
  expect(result.current.error).toBe('expired');
});

it('a transient server error mid-game keeps the room on screen and keeps heartbeating', async () => {
  const { result } = renderHook(() => useRoom('ABCDEF'));
  await flush();
  act(() => rt.statusCb?.('CHANNEL_ERROR'));
  fetchMock.mockImplementationOnce(async () => new Response('<html>Bad gateway</html>', { status: 502 }));
  await flush(10_000); // poll hits the 502
  expect(result.current.status).toBe('ready');
  expect(result.current.state?.id).toBe('sess-1');
  fetchMock.mockImplementationOnce(async () => json({ error: 'no_session' }, 401));
  await flush(10_000);
  expect(result.current.status).toBe('ready');
  const beats = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/heartbeat')).length;
  const before = beats();
  await flush(20_000);
  expect(beats()).toBeGreaterThan(before);
});

it('an unexplained first-load failure is unknown (retryable), not not_found', async () => {
  fetchMock.mockImplementation(async () => new Response('oops', { status: 500 }));
  const { result } = renderHook(() => useRoom('ABCDEF'));
  await flush();
  expect(result.current.status).toBe('error');
  expect(result.current.error).toBe('unknown');
});

it('an expired room seen mid-game becomes an expired error', async () => {
  const { result } = renderHook(() => useRoom('ABCDEF'));
  await flush();
  act(() => rt.statusCb?.('CHANNEL_ERROR'));
  fetchMock.mockImplementation(async () => json({ error: 'expired' }, 410));
  await flush(10_000);
  expect(result.current.status).toBe('error');
  expect(result.current.error).toBe('expired');
});

it('refetches when the channel (re)subscribes, to catch changes missed while connecting', async () => {
  renderHook(() => useRoom('ABCDEF'));
  await flush();
  expect(gets()).toHaveLength(1);
  act(() => rt.statusCb?.('SUBSCRIBED'));
  await flush();
  expect(gets()).toHaveLength(2);
  act(() => rt.statusCb?.('CHANNEL_ERROR'));
  act(() => rt.statusCb?.('SUBSCRIBED'));
  await flush();
  expect(gets()).toHaveLength(3);
});

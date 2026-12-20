// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { loadResults, saveSoloResults, type ResultsBundle } from './results';

afterEach(() => vi.unstubAllGlobals());

const bundle: ResultsBundle = {
  sessionId: 's1', mode: 'solo', config: { mode: 'solo', difficulty: 'spicy', rounds: 5, timer: false },
  meId: 'me', results: [], finishedAt: 1,
};

it('round-trips a solo bundle through localStorage', async () => {
  saveSoloResults(bundle);
  expect(await loadResults('s1')).toEqual(bundle);
});

it('returns null for an unknown id when the server says 404', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
  expect(await loadResults('nope')).toBeNull();
});

it('returns the server bundle for a room game', async () => {
  const room = { ...bundle, sessionId: 'r1', mode: 'friends' as const };
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(room), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  expect(await loadResults('r1')).toEqual(room);
  expect(fetchMock).toHaveBeenCalledWith('/api/results/r1', expect.anything());
});

it('returns null when offline', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));
  expect(await loadResults('x')).toBeNull();
});

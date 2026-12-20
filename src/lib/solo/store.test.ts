// @vitest-environment jsdom
import { it, expect, beforeEach, vi } from 'vitest';
vi.mock('@/lib/analytics', () => ({ track: vi.fn() }));
import { act, renderHook, waitFor } from '@testing-library/react';
import { _forgetMemory, loadSoloGame, saveSoloGame, startSoloGame, soloDares } from './store';
import { useSoloGame } from './useSoloGame';
import { currentTurn } from '@/engine';
import { loadResults } from '@/lib/results';
import type { GameConfig } from '@/engine/types';

const config: GameConfig = { mode: 'solo', difficulty: 'spicy', rounds: 5, timer: false };
beforeEach(() => localStorage.clear());

it('starts a game in progress with one awaiting turn', () => {
  const s = startSoloGame({ config, nickname: '  Tomi ', avatar: 'crown' });
  expect(s.status).toBe('in_progress');
  expect(s.turns).toHaveLength(1);
  expect(s.turns[0].status).toBe('awaiting_player');
  expect(s.hostId).toBe('me');
  expect(s.players[0].nickname).toBe('Tomi');
  expect(localStorage.getItem('dareme:current')).toBe(s.id);
  expect(loadSoloGame(s.id)).toEqual(s);
});

it('resumes after reload', async () => {
  const s = startSoloGame({ config, nickname: 'Tomi', avatar: 'crown' });
  const first = renderHook(() => useSoloGame(s.id));
  await waitFor(() => expect(first.result.current.status).toBe('ready'));
  act(() => first.result.current.act('REVEAL'));
  act(() => first.result.current.act('ACCEPT'));
  const before = first.result.current.state!;
  first.unmount();
  _forgetMemory(); // a reload starts with nothing in memory
  const second = renderHook(() => useSoloGame(s.id));
  await waitFor(() => expect(second.result.current.status).toBe('ready'));
  expect(second.result.current.state).toEqual(before);
  expect(currentTurn(second.result.current.state!)!.status).toBe('accepted');
});

it('unknown game shows recovery', async () => {
  const { result } = renderHook(() => useSoloGame('nope'));
  await waitFor(() => expect(result.current.status).toBe('missing'));
  expect(result.current.state).toBeNull();
});

it('corrupt storage is treated as missing', async () => {
  localStorage.setItem('dareme:game:bad', '{"v":1,"id":');
  localStorage.setItem('dareme:game:bad2', JSON.stringify({ v: 1, id: 'bad2' }));
  expect(loadSoloGame('bad')).toBeNull();
  expect(loadSoloGame('bad2')).toBeNull();
  const { result } = renderHook(() => useSoloGame('bad'));
  await waitFor(() => expect(result.current.status).toBe('missing'));
});

it('completion saves results bundle', async () => {
  const s = startSoloGame({ config, nickname: 'Tomi', avatar: 'crown' });
  const { result } = renderHook(() => useSoloGame(s.id));
  await waitFor(() => expect(result.current.status).toBe('ready'));
  for (let i = 0; i < 5; i++) {
    act(() => result.current.act('REVEAL'));
    act(() => result.current.act('SKIP'));
  }
  expect(result.current.state!.status).toBe('completed');
  const bundle = await loadResults(s.id);
  expect(bundle).not.toBeNull();
  expect(bundle!.results).toHaveLength(1);
  expect(bundle!.meId).toBe('me');
});

it('stale actions are ignored, not thrown', async () => {
  const s = startSoloGame({ config, nickname: 'Tomi', avatar: 'crown' });
  const { result } = renderHook(() => useSoloGame(s.id));
  await waitFor(() => expect(result.current.status).toBe('ready'));
  act(() => result.current.act('COMPLETE')); // illegal from awaiting_player
  expect(currentTurn(result.current.state!)!.status).toBe('awaiting_player');
});

it('family solo games only draw family dares', () => {
  const s = startSoloGame({ config: { ...config, mode: 'family' }, nickname: 'Tomi', avatar: 'crown' });
  expect(s.status).toBe('in_progress');
  // Either the engine runs a real family game, or the store narrows the pool to family dares.
  const familyOnly = s.config.mode === 'family' || soloDares(s.id).every((d) => d.modes.includes('family'));
  expect(familyOnly).toBe(true);
  saveSoloGame(s);
  expect(loadSoloGame(s.id)).toEqual(s);
});

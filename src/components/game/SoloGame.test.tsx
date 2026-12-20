// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { Suspense } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, prefetch: vi.fn() }) }));
vi.mock('@/lib/analytics', () => ({ track: vi.fn() }));
import { applyAction, computeAllResults, currentTurn } from '@/engine';
import { saveSoloResults } from '@/lib/results';
import { saveSoloGame, startSoloGame } from '@/lib/solo/store';
import { SoloGame } from './SoloGame';

afterEach(cleanup);

it('shows the recap in place at game end, without fetching the results route', async () => {
  let s = startSoloGame({ config: { mode: 'solo', difficulty: 'chill', rounds: 5, timer: false }, nickname: 'Tomi', avatar: 'crown' });
  while (s.status === 'in_progress') {
    for (const type of ['REVEAL', 'SKIP'] as const) {
      const r = applyAction(s, { type, by: 'me', turnId: currentTurn(s)!.id }, Date.now());
      if (!r.ok) throw new Error(r.error);
      s = r.state;
    }
  }
  saveSoloResults({ sessionId: s.id, mode: 'solo', config: s.config, meId: 'me', results: computeAllResults(s), finishedAt: 1 });
  saveSoloGame(s);
  expect(navigator.onLine).toBe(true); // a phone on weak data still says it is online

  const params = Promise.resolve({ sessionId: s.id });
  await act(async () => {
    render(<Suspense fallback={null}><SoloGame params={params} /></Suspense>);
  });
  fireEvent.click(await screen.findByRole('button', { name: /see your results/i }));
  expect(await screen.findByRole('heading', { name: 'Your December. Unfiltered.' })).toBeInTheDocument();
  expect(push).not.toHaveBeenCalled();
  expect(window.location.pathname).toBe(`/results/${s.id}`);
});

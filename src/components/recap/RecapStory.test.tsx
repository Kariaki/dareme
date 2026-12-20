// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
vi.mock('@/lib/analytics', () => ({ track: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
import { RecapStory } from './RecapStory';
import type { ResultsBundle } from '@/lib/results';
import { CATEGORIES, DIFFICULTIES } from '@/engine/constants';

afterEach(cleanup);
const zero = <K extends string>(ks: readonly K[]) => Object.fromEntries(ks.map((k) => [k, 0])) as Record<K, number>;

const bundle: ResultsBundle = {
  sessionId: 's1', mode: 'solo', config: { mode: 'solo', difficulty: 'spicy', rounds: 5, timer: false }, meId: 'me', finishedAt: 1,
  results: [{
    playerId: 'me', nickname: 'Tomi', avatar: 'crown', personaId: 'fearless_legend',
    stats: {
      presented: 5, accepted: 5, completed: 5, skipped: 0, timedOut: 0, abandoned: 0, resolved: 5, completionRate: 1, skipRate: 0,
      completedByCategory: { ...zero(CATEGORIES), performance: 5 }, completedByDifficulty: { ...zero(DIFFICULTIES), spicy: 5 },
      longestStreak: 5, points: 375, rank: null, playerCount: 1, favouriteCategory: 'performance',
    },
  }],
};

it('arrow keys move between slides', () => {
  render(<RecapStory bundle={bundle} autoAdvance={false} />);
  expect(screen.getByRole('heading', { name: 'Your December. Unfiltered.' })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(screen.getByText('5/5')).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'ArrowLeft' });
  expect(screen.getByRole('heading', { name: 'Your December. Unfiltered.' })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: ' ' });
  expect(screen.getByText('5/5')).toBeInTheDocument();
});

it('reaches the persona and share slides', () => {
  render(<RecapStory bundle={bundle} autoAdvance={false} />);
  for (let i = 0; i < 4; i++) fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(screen.getByRole('heading', { name: 'Fearless Legend' })).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(screen.getByRole('heading', { name: 'Your group chat needs to see this.' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /share my card/i })).toHaveAttribute('href', '/results/s1/share');
});

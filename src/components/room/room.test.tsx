// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { applyAction, createGame } from '@/engine';
import type { GameState } from '@/engine/types';
import type { UseRoom } from '@/lib/realtime/useRoom';

const hook = vi.hoisted(() => ({ value: null as unknown as UseRoom }));
vi.mock('@/lib/realtime/useRoom', () => ({ useRoom: () => hook.value }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

const { TurnStage } = await import('./TurnStage');
const { RoomClient } = await import('./RoomClient');
const { GameClient } = await import('./GameClient');

afterEach(cleanup);
const T0 = 1_766_000_000_000;
const DARE = { id: 'd900', text: 'Sing a carol', category: 'festive' as const, difficulty: 'chill' as const, modes: ['friends' as const], durationSec: 30, minPlayers: 1, tags: [] };

function accepted(): GameState {
  let s = createGame({ id: 's', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, host: { id: 'p0', nickname: 'Ada', avatar: 'crown' }, seed: 1, now: T0 });
  const steps = [
    { type: 'JOIN', player: { id: 'p1', nickname: 'Bo', avatar: 'bolt' } },
    { type: 'START', by: 'p0' },
    { type: 'REVEAL', by: 'p0', turnId: '1:p0' },
    { type: 'ACCEPT', by: 'p0', turnId: '1:p0' },
  ] as const;
  for (const a of steps) {
    const r = applyAction(s, a, T0 + 1, [DARE]);
    if (!r.ok) throw new Error(r.error);
    s = r.state;
  }
  return s;
}

it('double tap sends once, and a failed send can be retried', () => {
  const onAction = vi.fn();
  const s = accepted();
  const { rerender } = render(<TurnStage state={s} meId="p0" dares={[DARE]} onAction={onAction} pending={false} />);
  const done = screen.getByRole('button', { name: 'Done' });
  fireEvent.click(done);
  fireEvent.click(done);
  expect(onAction).toHaveBeenCalledTimes(1);
  rerender(<TurnStage state={s} meId="p0" dares={[DARE]} onAction={onAction} pending />);
  rerender(<TurnStage state={s} meId="p0" dares={[DARE]} onAction={onAction} pending={false} />); // request failed, state unchanged
  expect(screen.getByRole('button', { name: 'Done' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(onAction).toHaveBeenCalledTimes(2);
});

const base = { status: 'ready', pending: false, stalled: false, act: vi.fn(), join: vi.fn(), refetch: vi.fn() } as const;

it('an expired room shows the expired screen in the lobby and the game', () => {
  const s = { ...accepted(), status: 'expired' as const };
  hook.value = { ...base, state: s, meId: 'p0', name: 'Crew' };
  render(<RoomClient code="ABCDEF" />);
  expect(screen.getByTestId('room-error')).toHaveTextContent('This room has closed.');
  cleanup();
  render(<GameClient code="ABCDEF" />);
  expect(screen.getByTestId('room-error')).toHaveTextContent('This room has closed.');
});

it('an offline send tells the player to tap again', () => {
  hook.value = { ...base, state: accepted(), meId: 'p0', name: 'Crew', actionError: 'offline' };
  render(<GameClient code="ABCDEF" />);
  expect(screen.getByRole('status')).toHaveTextContent("Didn't send. Tap again.");
});

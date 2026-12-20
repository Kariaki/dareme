// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest';
import { act as actRTL, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { applyAction, createGame, currentTurn, POINTS } from '@/engine';
import { DARES } from '@/content/dares';
import type { Action, GameState } from '@/engine/types';
import { TurnStage } from './TurnStage';

afterEach(cleanup);

function solo(): GameState {
  const g = createGame({ id: 'g1', config: { mode: 'solo', difficulty: 'chaos', rounds: 5, timer: false }, host: { id: 'me', nickname: 'Tomi', avatar: 'crown' }, seed: 42, now: 1 });
  return step(g, { type: 'START', by: 'me' });
}
function step(s: GameState, a: Action): GameState {
  const r = applyAction(s, a, 2);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}
function act(s: GameState, type: 'REVEAL' | 'ACCEPT' | 'COMPLETE' | 'SKIP', by = 'me'): GameState {
  return step(s, { type, by, turnId: currentTurn(s)!.id });
}
function duo(): GameState {
  let g = createGame({ id: 'g2', config: { mode: 'friends', difficulty: 'spicy', rounds: 5, timer: false }, host: { id: 'a', nickname: 'Ada', avatar: 'crown' }, seed: 7, now: 1 });
  g = step(g, { type: 'JOIN', player: { id: 'b', nickname: 'Bayo', avatar: 'bolt' } });
  return step(g, { type: 'START', by: 'a' });
}

it('shows reveal with points for revealed turn', () => {
  const s = act(solo(), 'REVEAL');
  const dare = DARES.find((d) => d.id === currentTurn(s)!.dareId)!;
  render(<TurnStage state={s} meId="me" dares={DARES} onAction={() => {}} />);
  expect(screen.getByText(dare.text)).toBeInTheDocument();
  expect(screen.getByText(new RegExp(`${POINTS[dare.difficulty]}\\s*points`, 'i'))).toBeInTheDocument();
  expect(screen.getAllByText(/round 1\s*\/\s*5/i).length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: /do it/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /skip/i })).toBeInTheDocument();
});

it('accept moves to active view', () => {
  const revealed = act(solo(), 'REVEAL');
  const onAction = vi.fn();
  const { rerender } = render(<TurnStage state={revealed} meId="me" dares={DARES} onAction={onAction} />);
  fireEvent.click(screen.getByRole('button', { name: /do it/i }));
  expect(onAction).toHaveBeenCalledWith('ACCEPT');
  rerender(<TurnStage state={act(revealed, 'ACCEPT')} meId="me" dares={DARES} onAction={onAction} />);
  expect(screen.getByRole('button', { name: /done/i })).toBeEnabled();
});

it('double tap scores once', () => {
  const accepted = act(act(solo(), 'REVEAL'), 'ACCEPT');
  const onAction = vi.fn();
  render(<TurnStage state={accepted} meId="me" dares={DARES} onAction={onAction} />);
  const done = screen.getByRole('button', { name: /done/i });
  fireEvent.click(done);
  fireEvent.click(done);
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onAction).toHaveBeenCalledWith('COMPLETE');
});

it('skip feedback has no shaming words', () => {
  const skipped = act(act(solo(), 'REVEAL'), 'SKIP');
  render(<TurnStage state={skipped} meId="me" dares={DARES} onAction={() => {}} />);
  const feedback = screen.getByTestId('round-feedback');
  expect(feedback).toHaveTextContent('Strategic retreat? Interesting.');
  expect(feedback.textContent).not.toMatch(/coward|lame|-|−/i);
  expect(screen.getByRole('button', { name: /next dare/i })).toBeInTheDocument();
});

it('complete feedback shows the points won', () => {
  const s0 = act(act(solo(), 'REVEAL'), 'ACCEPT');
  const dare = DARES.find((d) => d.id === currentTurn(s0)!.dareId)!;
  render(<TurnStage state={act(s0, 'COMPLETE')} meId="me" dares={DARES} onAction={() => {}} />);
  expect(screen.getByTestId('round-feedback')).toHaveTextContent(`+${POINTS[dare.difficulty]} POINTS`);
  expect(screen.getByText('You actually did that.')).toBeInTheDocument();
});

it('not my turn shows up-next', () => {
  const s = act(duo(), 'REVEAL', 'a');
  render(<TurnStage state={s} meId="b" dares={DARES} onAction={() => {}} />);
  expect(screen.getByText(/ada, you're up/i)).toBeInTheDocument();
  const dare = DARES.find((d) => d.id === currentTurn(s)!.dareId)!;
  expect(screen.getByText(dare.text)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /do it/i })).toBeNull();
});

it('host skip button only for host when stalled', () => {
  const s = act(duo(), 'REVEAL', 'a');
  const onHostSkip = vi.fn();
  // b's turn is not current; make it b's turn by resolving a's turn first.
  const bTurn = act(s, 'SKIP', 'a');
  const { rerender } = render(<TurnStage state={bTurn} meId="a" dares={DARES} onAction={() => {}} onHostSkip={onHostSkip} stalled />);
  fireEvent.click(screen.getByRole('button', { name: /skip turn/i }));
  expect(onHostSkip).toHaveBeenCalledTimes(1);
  rerender(<TurnStage state={bTurn} meId="a" dares={DARES} onAction={() => {}} onHostSkip={onHostSkip} />);
  expect(screen.queryByRole('button', { name: /skip turn/i })).toBeNull();
  const hostTurn = act(bTurn, 'REVEAL', 'b');
  rerender(<TurnStage state={{ ...hostTurn, hostId: 'a' }} meId="b" dares={DARES} onAction={() => {}} onHostSkip={onHostSkip} stalled />);
  expect(screen.queryByRole('button', { name: /skip turn/i })).toBeNull();
});

it('pending disables the action buttons', () => {
  const s = act(solo(), 'REVEAL');
  render(<TurnStage state={s} meId="me" dares={DARES} onAction={() => {}} pending />);
  expect(screen.getByRole('button', { name: /do it/i })).toBeDisabled();
});

it('buttons unlock when a pending action fails and state does not change', () => {
  const accepted = act(act(solo(), 'REVEAL'), 'ACCEPT');
  const onAction = vi.fn();
  const { rerender } = render(<TurnStage state={accepted} meId="me" dares={DARES} onAction={onAction} />);
  fireEvent.click(screen.getByRole('button', { name: /done/i }));
  rerender(<TurnStage state={accepted} meId="me" dares={DARES} onAction={onAction} pending />);
  rerender(<TurnStage state={accepted} meId="me" dares={DARES} onAction={onAction} pending={false} />);
  expect(screen.getByRole('button', { name: /done/i })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: /done/i }));
  expect(onAction).toHaveBeenCalledTimes(2);
});

it('buttons unlock after a while when nothing changes (no pending signal)', () => {
  vi.useFakeTimers();
  try {
    const accepted = act(act(solo(), 'REVEAL'), 'ACCEPT');
    const onAction = vi.fn();
    render(<TurnStage state={accepted} meId="me" dares={DARES} onAction={onAction} />);
    fireEvent.click(screen.getByRole('button', { name: /done/i }));
    expect(screen.getByRole('button', { name: /done/i })).toBeDisabled();
    actRTL(() => { vi.advanceTimersByTime(5000); });
    expect(screen.getByRole('button', { name: /done/i })).toBeEnabled();
  } finally {
    vi.useRealTimers();
  }
});

it('two taps in the same event loop tick still score once', () => {
  const accepted = act(act(solo(), 'REVEAL'), 'ACCEPT');
  const onAction = vi.fn();
  render(<TurnStage state={accepted} meId="me" dares={DARES} onAction={onAction} />);
  const done = screen.getByRole('button', { name: /done/i });
  // Native clicks dispatched back to back, without React re-rendering between them.
  done.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  done.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(onAction).toHaveBeenCalledTimes(1);
});

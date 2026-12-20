'use client';
import { currentTurn } from '@/engine';
import type { Dare, GameState } from '@/engine/types';
import { ActiveDare } from './ActiveDare';
import { DareReveal } from './DareReveal';
import { GameHeader } from './GameHeader';
import { RoundFeedback } from './RoundFeedback';
import { UpNext } from './UpNext';
import { useTapGuard } from './useTapGuard';

export type TurnActionType = 'REVEAL' | 'ACCEPT' | 'COMPLETE' | 'SKIP' | 'TIME_UP';

export interface TurnStageProps {
  state: GameState;
  meId: string;
  dares: Dare[];                        // pass DARES
  onAction: (type: TurnActionType) => void;
  onHostSkip?: () => void;              // shown only when meId === state.hostId and the turn is stalled
  pending?: boolean;                    // disables buttons while a request is in flight
  stalled?: boolean;                    // multiplayer computes this; solo never sets it
  exitHref?: string;
}

/** The screen for the current turn. Shared by solo (local state) and rooms (server state). */
export function TurnStage({ state, meId, dares, onAction, onHostSkip, pending, stalled, exitHref }: TurnStageProps) {
  const turn = currentTurn(state);
  const { locked, guard } = useTapGuard(turn ? `${turn.id}:${turn.status}` : 'none', pending);
  if (!turn) return null;

  const disabled = pending || locked;
  const dare = turn.dareId ? dares.find((d) => d.id === turn.dareId) ?? null : null;
  const index = state.turns.length - 1;
  const score = state.tally[meId]?.score ?? 0;
  const send = (type: TurnActionType) => guard(() => onAction(type));

  let body: React.ReactNode;
  if (turn.playerId !== meId) {
    const showHostSkip = Boolean(onHostSkip && stalled && meId === state.hostId);
    body = (
      <UpNext
        player={state.players.find((p) => p.id === turn.playerId)}
        turn={turn}
        dare={dare}
        rounds={state.config.rounds}
        onHostSkip={showHostSkip ? guard(() => onHostSkip!()) : undefined}
        disabled={disabled}
      />
    );
  } else if (turn.status === 'awaiting_player') {
    const previous = [...state.turns].reverse().find((t) => t.playerId === meId && t.id !== turn.id && t.resolvedAt !== null) ?? null;
    body = <RoundFeedback previous={previous} round={turn.round} onNext={send('REVEAL')} disabled={disabled} />;
  } else if (turn.status === 'revealed' && dare) {
    body = (
      <DareReveal dare={dare} round={turn.round} rounds={state.config.rounds} index={index}
        onAccept={send('ACCEPT')} onSkip={send('SKIP')} disabled={disabled} />
    );
  } else if (turn.status === 'accepted' && dare) {
    body = (
      <ActiveDare dare={dare} turnId={turn.id} timer={state.config.timer}
        onDone={send('COMPLETE')} onSkip={send('SKIP')} onTimeUp={send('TIME_UP')} disabled={disabled} />
    );
  } else {
    body = <p className="mt-10 font-display text-2xl font-black">Hold on…</p>;
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <GameHeader round={turn.round} rounds={state.config.rounds} score={score} exitHref={exitHref} />
      <div key={`${turn.id}:${turn.status}`} className="flex flex-1 flex-col">{body}</div>
    </div>
  );
}

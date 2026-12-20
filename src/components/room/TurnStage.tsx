'use client';
// LOCAL STUB of track 2's TurnStage (src/components/game/TurnStage.tsx). Same props, minimal visuals.
// Swap the import in the room game screen to the real component at integration.
import { useEffect, useRef, useState } from 'react';
import { currentTurn } from '@/engine/machine';
import type { Dare, GameState } from '@/engine/types';
import { POINTS } from '@/engine/constants';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/AvatarPicker';

export interface TurnStageProps {
  state: GameState;
  meId: string;
  dares: Dare[];
  onAction: (type: 'REVEAL' | 'ACCEPT' | 'COMPLETE' | 'SKIP' | 'TIME_UP') => void;
  onHostSkip?: () => void;
  pending?: boolean;
  stalled?: boolean;
}

function Countdown({ seconds, startedAt, onDone }: { seconds: number; startedAt: number; onDone: () => void }) {
  const [left, setLeft] = useState(seconds);
  const fired = useRef(false);
  useEffect(() => {
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.ceil(seconds - (Date.now() - startedAt) / 1000));
      setLeft(remaining);
      if (remaining === 0 && !fired.current) {
        fired.current = true;
        onDone();
      }
    }, 250);
    return () => clearInterval(id);
  }, [seconds, startedAt, onDone]);
  return <p aria-live="polite" className="font-display text-4xl font-black">{left}s</p>;
}

export function TurnStage({ state, meId, dares, onAction, onHostSkip, pending, stalled }: TurnStageProps) {
  const turn = currentTurn(state);
  // A tap locks synchronously (no double submits); the lock lifts when the request ends or the
  // state moves on, so a send that failed can be tapped again.
  const tapLock = useRef(false);
  useEffect(() => {
    tapLock.current = false;
  }, [pending, state.updatedAt]);
  const locked = Boolean(pending);
  const tap = (fn: () => void) => () => {
    if (locked || tapLock.current) return;
    tapLock.current = true;
    fn();
  };
  if (!turn) return null;
  const player = state.players.find((p) => p.id === turn.playerId);
  const dare = dares.find((d) => d.id === turn.dareId);
  const mine = turn.playerId === meId;
  const isHost = meId === state.hostId;
  const previous = [...state.turns].reverse().find((t) => t.playerId === meId && t.resolvedAt !== null);

  return (
    <section data-testid="turn-stage" data-turn={turn.id} data-turn-status={turn.status} className="flex flex-1 flex-col gap-5">
      <p className="font-sans text-sm font-bold uppercase opacity-80">Round {turn.round}/{state.config.rounds}</p>

      {!mine && (
        <div className="flex flex-col items-start gap-3">
          {player && <Avatar id={player.avatar} className="size-16 text-4xl" />}
          <h2 className="font-display text-4xl font-black leading-[0.9]">{player?.nickname ?? 'Someone'}, you&apos;re up</h2>
          {dare && turn.status !== 'awaiting_player' && (
            <p className="rounded-2xl bg-cream/10 p-4 text-lg">{dare.text}</p>
          )}
          {!dare && <p className="opacity-80">Waiting for their dare…</p>}
        </div>
      )}

      {mine && turn.status === 'awaiting_player' && (
        <div className="flex flex-col gap-4">
          {previous && (
            <p className="font-display text-2xl font-black">
              {previous.status === 'completed' ? `+${previous.points} POINTS. You actually did that.` : 'Strategic retreat? Interesting.'}
            </p>
          )}
          <h2 className="font-display text-5xl font-black leading-[0.9]">Your turn.</h2>
          <Button size="lg" onClick={tap(() => onAction('REVEAL'))} disabled={locked}>Next dare</Button>
        </div>
      )}

      {mine && turn.status === 'revealed' && dare && (
        <div className="flex flex-col gap-4">
          <p className="text-sm font-bold uppercase">{dare.category} · {dare.difficulty} · {POINTS[dare.difficulty]} pts</p>
          <h2 data-testid="dare-text" className="font-display text-3xl font-black leading-tight">{dare.text}</h2>
          {dare.instructions && <p>{dare.instructions}</p>}
          <Button size="lg" onClick={tap(() => onAction('ACCEPT'))} disabled={locked}>DO IT</Button>
          <Button variant="ghost" onClick={tap(() => onAction('SKIP'))} disabled={locked}>Skip</Button>
        </div>
      )}

      {mine && turn.status === 'accepted' && dare && (
        <div className="flex flex-col gap-4">
          <h2 className="font-display text-3xl font-black leading-tight">{dare.text}</h2>
          {state.config.timer && turn.revealedAt && (
            <Countdown seconds={dare.durationSec} startedAt={turn.revealedAt} onDone={() => onAction('TIME_UP')} />
          )}
          {dare.whatsapp && (
            <a className="underline" href={`https://wa.me/?text=${encodeURIComponent(dare.whatsapp.message)}`} target="_blank" rel="noopener noreferrer">
              {dare.whatsapp.label} (optional)
            </a>
          )}
          <Button size="lg" onClick={tap(() => onAction('COMPLETE'))} disabled={locked}>Done</Button>
          <Button variant="ghost" onClick={tap(() => onAction('SKIP'))} disabled={locked}>Skip</Button>
        </div>
      )}

      {isHost && stalled && !mine && onHostSkip && (
        <div className="mt-auto flex flex-col gap-2">
          <p className="text-sm opacity-80">Looks like {player?.nickname ?? 'they'} stepped away.</p>
          <Button variant="secondary" onClick={tap(onHostSkip)} disabled={locked}>Skip turn</Button>
        </div>
      )}
    </section>
  );
}

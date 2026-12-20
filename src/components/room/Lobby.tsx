'use client';
import { LogOut, Play } from 'lucide-react';
import { COUPLES_PLAYERS, MAX_PLAYERS, MIN_PLAYERS } from '@/engine/constants';
import type { GameState } from '@/engine/types';
import { Button } from '@/components/ui/Button';
import { InvitePanel } from './InvitePanel';
import { PlayerGrid } from './PlayerGrid';

const MODE_LABEL = { friends: 'Friends', couples: 'Couples', family: 'Family', solo: 'Solo' } as const;

export function Lobby({ state, meId, name, code, pending, onStart, onLeave }: {
  state: GameState; meId: string; name: string; code: string; pending: boolean;
  onStart: () => void; onLeave: () => void;
}) {
  const active = state.players.filter((p) => !p.left).length;
  const couples = state.config.mode === 'couples';
  const cap = couples ? COUPLES_PLAYERS : MAX_PLAYERS;
  const canStart = couples ? active === COUPLES_PLAYERS : active >= MIN_PLAYERS;
  const isHost = state.hostId === meId;
  const { difficulty, rounds, timer, mode } = state.config;

  return (
    <div className="flex flex-1 flex-col gap-6 py-6">
      <header className="flex flex-col gap-1">
        <p className="font-sans text-xs font-bold uppercase opacity-70">Lobby</p>
        <h1 className="font-display text-4xl font-black leading-[0.9] tracking-tight">{name}</h1>
        <p className="text-sm opacity-80">
          {MODE_LABEL[mode]} · {difficulty[0].toUpperCase() + difficulty.slice(1)} · {rounds} rounds · Timer {timer ? 'on' : 'off'}
        </p>
      </header>

      <InvitePanel code={code} />

      <section className="flex flex-col gap-3">
        <h2 className="flex items-baseline justify-between font-display text-xl font-black">
          The crew <span data-testid="player-count" className="font-sans text-base">{active}/{cap}</span>
        </h2>
        <PlayerGrid state={state} meId={meId} />
      </section>

      <div className="mt-auto flex flex-col gap-3">
        {isHost ? (
          <>
            <Button size="lg" icon={Play} onClick={onStart} disabled={!canStart || pending}>Start game</Button>
            {!canStart && (
              <p className="text-center text-sm opacity-80">
                {couples ? 'Couples rooms need exactly 2 players.' : 'Waiting for at least one more player.'}
              </p>
            )}
          </>
        ) : (
          <p className="text-center font-display text-lg font-black">Waiting for the host to start…</p>
        )}
        <Button variant="ghost" icon={LogOut} onClick={onLeave} disabled={pending}>Leave</Button>
      </div>
    </div>
  );
}

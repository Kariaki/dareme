'use client';
import { SkipForward } from 'lucide-react';
import { Avatar } from '@/components/ui/AvatarPicker';
import { Button } from '@/components/ui/Button';
import type { Dare, PlayerSlot, Turn } from '@/engine/types';
import { CATEGORY_LABEL, DIFFICULTY_LABEL } from './labels';

/** Someone else's turn: who's up, and their dare once it's revealed. */
export function UpNext({ player, turn, dare, rounds, onHostSkip, disabled }: {
  player: PlayerSlot | undefined;
  turn: Turn;
  dare: Dare | null;
  rounds: number;
  onHostSkip?: () => void;
  disabled?: boolean;
}) {
  const name = player?.nickname ?? 'Next player';
  return (
    <section className="-mx-5 flex flex-1 flex-col gap-5 bg-violet px-5 pb-4 pt-8 text-cream">
      <p className="font-display text-sm font-black uppercase tracking-widest">Round {turn.round} / {rounds}</p>
      <div className="flex items-center gap-4">
        {player && <Avatar id={player.avatar} className="size-20 shrink-0 border-4 border-ink text-5xl" />}
        {/* Nickname is plain text: React escapes it. */}
        <h2 className="min-w-0 break-words font-display text-4xl font-black uppercase italic leading-[0.9]">
          {name}, you&apos;re up
        </h2>
      </div>
      {dare && (turn.status === 'revealed' || turn.status === 'accepted') ? (
        <div className="rounded-sm border-4 border-ink bg-cream p-4 text-ink shadow-[5px_5px_0_#0B0B0B]">
          <p className="font-display text-xs font-black uppercase tracking-widest">
            {CATEGORY_LABEL[dare.category]} · {DIFFICULTY_LABEL[dare.difficulty]} {turn.status === 'accepted' ? '· doing it now' : ''}
          </p>
          <p className="mt-2 break-words font-display text-2xl font-black leading-tight">{dare.text}</p>
        </div>
      ) : (
        <p className="text-lg">Waiting for {name} to reveal their dare…</p>
      )}
      {onHostSkip && (
        <div className="mt-auto pt-2">
          <Button variant="ghost" icon={SkipForward} onClick={onHostSkip} disabled={disabled}>
            Skip turn
          </Button>
          <p className="mt-2 text-center text-sm opacity-80">No points lost. They can jump back in next round.</p>
        </div>
      )}
    </section>
  );
}

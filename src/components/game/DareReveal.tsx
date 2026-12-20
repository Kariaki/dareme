'use client';
import { Flame, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Shape } from '@/components/ui/Shape';
import { POINTS } from '@/engine/constants';
import type { Dare } from '@/engine/types';
import { CATEGORY_LABEL, DIFFICULTY_LABEL, DIFFICULTY_TONE, dareTextSize } from './labels';
import { RevealMotion } from './RevealMotion';

/** The dare, big. Players choose: do it, or skip (always free). Read-only when `onAccept` is absent. */
export function DareReveal({ dare, round, rounds, index, onAccept, onSkip, disabled }: {
  dare: Dare;
  round: number;
  rounds: number;
  index: number;
  onAccept?: () => void;
  onSkip?: () => void;
  disabled?: boolean;
}) {
  const tone = DIFFICULTY_TONE[dare.difficulty];
  return (
    <section className={`relative -mx-5 flex flex-1 flex-col gap-5 px-5 pb-44 pt-6 ${tone.bg} ${tone.fg}`} aria-labelledby="dare-text">
      <Shape kind="star" color="currentColor" className="pointer-events-none absolute right-4 top-4 size-16 opacity-20" />
      <div className="flex flex-wrap items-center gap-2 font-display text-xs font-black uppercase tracking-widest">
        <span className={`px-2 py-1 ${tone.chip}`}>Round {round} / {rounds}</span>
        <span className={`px-2 py-1 ${tone.chip}`}>{CATEGORY_LABEL[dare.category]}</span>
        <span className={`px-2 py-1 ${tone.chip}`}>{DIFFICULTY_LABEL[dare.difficulty]}</span>
      </div>
      <RevealMotion index={index} className="flex flex-col gap-4">
        <p className="font-display text-sm font-black uppercase tracking-widest">I dare you to…</p>
        <h2 id="dare-text" className={`break-words font-display ${dareTextSize(dare.text)} font-black leading-[0.95] tracking-tight`}>
          {dare.text}
        </h2>
        {dare.instructions && <p className="text-base font-medium leading-snug opacity-90">{dare.instructions}</p>}
      </RevealMotion>
      <p className="font-display text-2xl font-black uppercase italic">
        {POINTS[dare.difficulty]} points
      </p>
      {onAccept && onSkip && (
        <div className={`fixed inset-x-0 bottom-0 z-20 mx-auto flex w-full max-w-[430px] flex-col gap-3 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 ${tone.bg}`}>
          <Button variant={dare.difficulty === 'spicy' ? 'danger' : 'primary'} size="lg" icon={Flame} onClick={onAccept} disabled={disabled}>
            DO IT
          </Button>
          <Button variant="ghost" icon={Undo2} onClick={onSkip} disabled={disabled}>
            Skip this one
          </Button>
        </div>
      )}
    </section>
  );
}

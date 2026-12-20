'use client';
import { Check, MessageCircle, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Dare } from '@/engine/types';
import { Countdown } from './Countdown';
import { DIFFICULTY_TONE, whatsappLink } from './labels';

/** The dare is on. Optional timer and WhatsApp extra; the player reports Done or Skip. */
export function ActiveDare({ dare, turnId, timer, onDone, onSkip, onTimeUp, disabled }: {
  dare: Dare;
  turnId: string;
  timer: boolean;
  onDone: () => void;
  onSkip: () => void;
  onTimeUp: () => void;
  disabled?: boolean;
}) {
  const tone = DIFFICULTY_TONE[dare.difficulty];
  return (
    <section className={`-mx-5 flex flex-1 flex-col gap-4 px-5 pb-4 pt-6 ${tone.bg} ${tone.fg}`} aria-labelledby="active-dare">
      <p className="font-display text-sm font-black uppercase tracking-widest">You&apos;re on. Go!</p>
      <h2 id="active-dare" className="break-words font-display text-[clamp(1.5rem,7vw,2.25rem)] font-black leading-[0.95] tracking-tight">
        {dare.text}
      </h2>
      {dare.instructions && <p className="text-base font-medium leading-snug opacity-90">{dare.instructions}</p>}
      {timer && <Countdown timerId={turnId} seconds={dare.durationSec} onDone={onTimeUp} />}
      {dare.whatsapp && (
        <a href={whatsappLink(dare.whatsapp.message)} target="_blank" rel="noopener noreferrer"
          className="flex min-h-12 items-center gap-3 rounded-full bg-whatsapp px-5 font-display font-black text-ink">
          <MessageCircle className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">{dare.whatsapp.label}</span>
          {!/optional/i.test(dare.whatsapp.label) && <span className="text-xs font-bold uppercase opacity-80">Optional</span>}
        </a>
      )}
      <p className="text-sm opacity-80">Nobody&apos;s checking. Your crew is the judge.</p>
      <div className="mt-auto flex flex-col gap-3 pt-2">
        <Button variant="secondary" size="lg" icon={Check} onClick={onDone} disabled={disabled}>
          Done
        </Button>
        <Button variant="ghost" icon={Undo2} onClick={onSkip} disabled={disabled}>
          Skip
        </Button>
      </div>
    </section>
  );
}

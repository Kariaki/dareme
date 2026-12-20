'use client';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Shape } from '@/components/ui/Shape';
import type { Turn } from '@/engine/types';

/** Between dares: how the last one went (never a penalty), then "Next dare". */
export function RoundFeedback({ previous, round, onNext, disabled }: {
  previous: Turn | null;
  round: number;
  onNext: () => void;
  disabled?: boolean;
}) {
  const reduce = useReducedMotion();
  let headline: string;
  let line: string;
  let bg = 'bg-ink text-cream';
  if (!previous) {
    headline = `Round ${round}`;
    line = 'First dare loading. Breathe.';
  } else if (previous.status === 'completed') {
    headline = `+${previous.points} POINTS`;
    line = 'You actually did that.';
    bg = 'bg-pine text-cream';
  } else if (previous.status === 'skipped') {
    headline = 'Skipped';
    line = 'Strategic retreat? Interesting.';
    bg = 'bg-violet text-cream';
  } else {
    headline = "Time's up";
    line = 'The clock won this one. No wahala.';
    bg = 'bg-violet text-cream';
  }
  return (
    <section data-testid="round-feedback" className={`-mx-5 flex flex-1 flex-col gap-6 px-5 pb-4 pt-10 ${bg}`}>
      <div className="relative mt-6">
        <Shape kind="jagged" color="#FFC700" className="absolute -left-4 -top-8 size-40 opacity-90" />
        <motion.p
          className="relative break-words font-display text-[clamp(2.5rem,13vw,3.75rem)] font-black uppercase italic leading-[0.9] tracking-tight text-ink"
          initial={reduce ? false : { scale: 1.6, rotate: -8, opacity: 0 }}
          animate={{ scale: 1, rotate: -3, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 20 }}
        >
          <span className="bg-cream px-2">{headline}</span>
        </motion.p>
      </div>
      <p className="mt-10 font-display text-3xl font-black leading-tight">{line}</p>
      <div className="mt-auto pt-2">
        <Button size="lg" icon={ArrowRight} onClick={onNext} disabled={disabled}>
          {previous ? 'Next dare' : 'Reveal my dare'}
        </Button>
      </div>
    </section>
  );
}

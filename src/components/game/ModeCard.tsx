import Link from 'next/link';
import type { ReactNode } from 'react';

type Tone = 'yellow' | 'cherry' | 'pine' | 'violet' | 'pink' | 'cream';

const TONES: Record<Tone, string> = {
  yellow: 'bg-yellow text-ink',
  cherry: 'bg-cherry text-cream',
  pine: 'bg-pine text-cream',
  violet: 'bg-violet text-cream',
  pink: 'bg-pink text-ink',
  cream: 'bg-cream text-ink',
};

export interface ModeCardProps {
  title: string;
  description: string;
  emoji: string;
  tone: Tone;
  href?: string;
  /** Button action, or a side effect (analytics) when it is a link. */
  onClick?: () => void;
  /** Shown instead of a link when the mode can't be played yet (e.g. rooms switched off). */
  disabledNote?: string;
  tilt?: 'left' | 'right';
}

/** A poster strip for one way of playing. Link, button, or a "coming soon" sticker. */
export function ModeCard({ title, description, emoji, tone, href, onClick, disabledNote, tilt }: ModeCardProps) {
  const rotate = tilt === 'left' ? '-rotate-1' : tilt === 'right' ? 'rotate-1' : '';
  const body: ReactNode = (
    <>
      <span aria-hidden className="text-5xl leading-none drop-shadow-[2px_2px_0_#0B0B0B]">{emoji}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-display text-3xl font-black uppercase italic leading-none tracking-tight">{title}</span>
        <span className="mt-1 text-sm font-medium leading-snug opacity-90">{description}</span>
      </span>
    </>
  );
  const base = `relative flex min-h-24 w-full items-center gap-4 rounded-sm border-4 border-ink px-4 py-4 text-left shadow-[6px_6px_0_#0B0B0B] ${TONES[tone]} ${rotate}`;
  const interactive = 'transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none';

  if (disabledNote) {
    return (
      <div className={`${base} opacity-60`} aria-disabled="true">
        {body}
        <span className="absolute -top-3 right-3 rotate-3 bg-ink px-2 py-1 font-display text-xs font-black uppercase text-yellow">
          {disabledNote}
        </span>
      </div>
    );
  }
  if (href) {
    return (
      <Link href={href} onClick={onClick} className={`${base} ${interactive}`}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={`${base} ${interactive}`}>
      {body}
    </button>
  );
}

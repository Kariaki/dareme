'use client';
import Link from 'next/link';
import { RotateCcw, Share2 } from 'lucide-react';
import { buttonClasses } from '@/components/ui/Button';
import { Shape } from '@/components/ui/Shape';
import { track } from '@/lib/analytics';
import { SlideShell } from './SlideShell';

export function ShareSlide({ sessionId }: { sessionId: string }) {
  return (
    <SlideShell className="bg-ink text-cream">
      <Shape kind="arrow" color="#25D366" className="absolute right-6 top-28 h-14 w-36 rotate-12" />
      <h2 className="mt-16 font-display text-6xl font-black uppercase italic leading-[0.88] tracking-tight">
        Your group chat <span className="text-whatsapp">needs to see this.</span>
      </h2>
      <div className="mt-auto flex flex-col gap-3">
        <Link href={`/results/${sessionId}/share`} className={buttonClasses('whatsapp', 'lg')}>
          <Share2 className="size-6 shrink-0" aria-hidden />
          <span className="flex-1 text-left">Share my card</span>
        </Link>
        <Link href="/play/solo" onClick={() => track('replay', { from: 'recap' })} className={buttonClasses('ghost', 'md')}>
          <RotateCcw className="size-6 shrink-0" aria-hidden />
          <span className="flex-1 text-left">Play again</span>
        </Link>
      </div>
    </SlideShell>
  );
}

'use client';
import Link from 'next/link';
import { Suspense, use } from 'react';
import { browser } from 'react-dom';
import { Play } from 'lucide-react';
import { currentSoloGameId } from '@/lib/solo/store';

/** "Continue your game" sticker when an unfinished solo game is saved on this phone. */
export function ResumeBanner() {
  return (
    <Suspense fallback={null}>
      <Banner />
    </Suspense>
  );
}

function Banner() {
  use(browser('The unfinished game is saved in localStorage.'));
  const id = currentSoloGameId();
  if (!id) return null;
  return (
    <Link
      href={`/game/${id}`}
      className="flex min-h-12 items-center gap-3 rounded-sm border-4 border-ink bg-cream px-4 py-2 font-display font-black text-ink shadow-[4px_4px_0_#0B0B0B]"
    >
      <Play className="size-5 shrink-0" aria-hidden />
      <span className="flex-1">Your game is still waiting. Continue?</span>
    </Link>
  );
}

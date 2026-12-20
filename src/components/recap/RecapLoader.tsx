'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Screen } from '@/components/ui/Screen';
import { buttonClasses } from '@/components/ui/Button';
import { loadResults, type ResultsBundle } from '@/lib/results';
import { RecapStory } from './RecapStory';

/** Loads a results bundle (this phone first, then the server) and plays the recap. */
export function RecapLoader({ sessionId }: { sessionId: string }) {
  const [loaded, setLoaded] = useState<{ id: string; bundle: ResultsBundle | null } | null>(null);

  useEffect(() => {
    let live = true;
    loadResults(sessionId).then((bundle) => {
      if (live) setLoaded({ id: sessionId, bundle: bundle && bundle.results.length ? bundle : null });
    });
    return () => {
      live = false;
    };
  }, [sessionId]);

  if (!loaded || loaded.id !== sessionId) {
    return (
      <Screen tone="ink" className="justify-center">
        <p className="font-display text-3xl font-black uppercase italic">Counting the evidence…</p>
      </Screen>
    );
  }
  if (!loaded.bundle) {
    return (
      <Screen tone="violet" className="justify-center gap-6">
        <h1 className="font-display text-5xl font-black uppercase italic leading-[0.9]">We couldn&apos;t find these results</h1>
        <p className="text-lg">Solo results live on the phone that played them. Rooms keep theirs for 24 hours.</p>
        <Link href="/play/solo" className={buttonClasses('primary', 'lg')}>
          <span className="flex-1 text-center">Play solo</span>
        </Link>
        <Link href="/" className={buttonClasses('ghost', 'md')}>
          <span className="flex-1 text-center">Home</span>
        </Link>
      </Screen>
    );
  }
  return <RecapStory bundle={loaded.bundle} />;
}

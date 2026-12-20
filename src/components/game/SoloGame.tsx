'use client';
import Link from 'next/link';
import { use, useCallback, useEffect, useState } from 'react';
import { Screen } from '@/components/ui/Screen';
import { buttonClasses } from '@/components/ui/Button';
import { useSoloGame } from '@/lib/solo/useSoloGame';
import { soloDares, SOLO_PLAYER_ID } from '@/lib/solo/store';
import { TurnStage } from './TurnStage';
import { GameIntro } from './GameIntro';
import { GameOver } from './GameOver';
import { RecapLoader } from '@/components/recap/RecapLoader';

const introKey = (id: string) => `dareme:intro:${id}`;

function introSeen(id: string): boolean {
  try {
    return sessionStorage.getItem(introKey(id)) === '1';
  } catch {
    return false;
  }
}

export function SoloGame({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId: id } = use(params);
  const { state, status, act } = useSoloGame(id);
  const [introDone, setIntroDone] = useState(false);
  const [recapHere, setRecapHere] = useState(false);

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(introKey(id), '1');
    } catch {
      // fine
    }
    setIntroDone(true);
  }, [id]);

  // Always show the recap right here: the results are on this phone, and fetching the results
  // route can hang on weak data even when the phone says it is online. The URL still moves to
  // /results/{id}, so a refresh or a shared link opens the real results page.
  const toResults = useCallback(() => {
    window.history.pushState(null, '', `/results/${id}`);
    setRecapHere(true);
  }, [id]);

  useEffect(() => {
    if (!recapHere) return;
    const onPop = () => {
      if (!window.location.pathname.startsWith('/results/')) setRecapHere(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [recapHere]);

  if (status === 'loading') return <Screen tone="ink"><span className="sr-only">Loading your game</span></Screen>;

  if (status === 'missing' || !state) {
    return (
      <Screen tone="cherry" className="justify-center gap-6">
        <h1 className="font-display text-5xl font-black uppercase italic leading-[0.9]">Game not found</h1>
        <p className="text-lg">This game isn&apos;t saved on this phone. Solo games live on the device they started on.</p>
        <Link href="/play/solo" className={buttonClasses('primary', 'lg')}>
          <span className="flex-1 text-center">Play solo</span>
        </Link>
        <Link href="/" className={buttonClasses('ghost', 'md')}>
          <span className="flex-1 text-center">Home</span>
        </Link>
      </Screen>
    );
  }

  if (state.status === 'completed') {
    if (recapHere) return <RecapLoader sessionId={id} />;
    return (
      <Screen tone="ink">
        <GameOver href={`/results/${id}`} onDone={toResults} />
      </Screen>
    );
  }

  const firstTurn = state.turns.length === 1 && state.turns[0].status === 'awaiting_player';
  const showIntro = firstTurn && !introDone && !introSeen(id);

  return (
    <Screen tone="ink" className="pb-safe">
      <TurnStage state={state} meId={SOLO_PLAYER_ID} dares={soloDares(id)} onAction={act} />
      {showIntro && <GameIntro solo onDone={finishIntro} />}
    </Screen>
  );
}

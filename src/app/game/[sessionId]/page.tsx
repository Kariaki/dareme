import { Suspense } from 'react';
import { Screen } from '@/components/ui/Screen';
import { SoloGame } from '@/components/game/SoloGame';

// The game lives on this phone, so the server only sends the shell; the id is read in the browser.
export default function SoloGamePage({ params }: PageProps<'/game/[sessionId]'>) {
  return (
    <Suspense fallback={<Screen tone="ink"><span className="sr-only">Loading your game</span></Screen>}>
      <SoloGame params={params} />
    </Suspense>
  );
}

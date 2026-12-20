import { Suspense } from 'react';
import { Screen } from '@/components/ui/Screen';
import { SoloSetup } from '@/components/game/SoloSetup';

export default function SoloSetupPage() {
  return (
    <Screen tone="yellow" className="gap-6 pb-8">
      <Suspense fallback={<p className="mt-10 font-display text-3xl font-black uppercase">Loading…</p>}>
        <SoloSetup />
      </Suspense>
    </Screen>
  );
}

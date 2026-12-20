import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Screen } from '@/components/ui/Screen';
import { Wordmark } from '@/components/ui/Wordmark';
import { SharePanel } from '@/components/cards/SharePanel';

export const metadata: Metadata = { title: 'Share your card — DARE ME!', robots: { index: false } };

export default function SharePage({ params }: PageProps<'/results/[sessionId]/share'>) {
  return (
    <Screen className="gap-6">
      <Wordmark size="sm" className="mt-2" />
      <Suspense fallback={<p className="m-auto text-cream/70">Loading your card…</p>}>
        <Panel params={params} />
      </Suspense>
    </Screen>
  );
}

async function Panel({ params }: Pick<PageProps<'/results/[sessionId]/share'>, 'params'>) {
  const { sessionId } = await params;
  return <SharePanel sessionId={sessionId} />;
}

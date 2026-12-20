import { Suspense, use } from 'react';
import { Screen } from '@/components/ui/Screen';
import { RecapLoader } from '@/components/recap/RecapLoader';

function Recap({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  return <RecapLoader sessionId={sessionId} />;
}

// Results are loaded in the browser (solo results never leave the phone).
export default function ResultsPage({ params }: PageProps<'/results/[sessionId]'>) {
  return (
    <Suspense fallback={<Screen tone="ink"><span className="sr-only">Loading results</span></Screen>}>
      <Recap params={params} />
    </Suspense>
  );
}

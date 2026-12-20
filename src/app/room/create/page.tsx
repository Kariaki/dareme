import { Suspense } from 'react';
import { Screen } from '@/components/ui/Screen';
import { CreateRoomForm } from '@/components/room/CreateRoomForm';
import { RoomsOff } from '@/components/room/RoomsOff';
import { ROOMS_ENABLED } from '@/lib/flags';

async function Form({ searchParams }: { searchParams: PageProps<'/room/create'>['searchParams'] }) {
  const { mode } = await searchParams;
  const initialMode = mode === 'couples' || mode === 'family' ? mode : 'friends';
  return <CreateRoomForm initialMode={initialMode} />;
}

export default function CreateRoomPage({ searchParams }: PageProps<'/room/create'>) {
  if (!ROOMS_ENABLED) return <RoomsOff />;
  return (
    <Screen tone="pine">
      <Suspense fallback={<p role="status" className="py-6 font-display text-2xl font-black">Loading…</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </Screen>
  );
}

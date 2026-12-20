import { Suspense } from 'react';
import { Loading, RoomClient } from '@/components/room/RoomClient';
import { RoomError } from '@/components/room/RoomError';
import { RoomsOff } from '@/components/room/RoomsOff';
import { ROOMS_ENABLED } from '@/lib/flags';
import { normaliseCode } from '@/lib/rooms/code';

async function Room({ params }: { params: PageProps<'/room/[code]'>['params'] }) {
  const code = normaliseCode((await params).code);
  if (!code) return <RoomError kind="not_found" />;
  return <RoomClient code={code} />;
}

export default function RoomPage({ params }: PageProps<'/room/[code]'>) {
  if (!ROOMS_ENABLED) return <RoomsOff />;
  return (
    <Suspense fallback={<Loading />}>
      <Room params={params} />
    </Suspense>
  );
}

import { Suspense } from 'react';
import { GameClient } from '@/components/room/GameClient';
import { Loading } from '@/components/room/RoomClient';
import { RoomError } from '@/components/room/RoomError';
import { RoomsOff } from '@/components/room/RoomsOff';
import { ROOMS_ENABLED } from '@/lib/flags';
import { normaliseCode } from '@/lib/rooms/code';

async function Game({ params }: { params: PageProps<'/room/[code]/game'>['params'] }) {
  const code = normaliseCode((await params).code);
  if (!code) return <RoomError kind="not_found" />;
  return <GameClient code={code} />;
}

export default function RoomGamePage({ params }: PageProps<'/room/[code]/game'>) {
  if (!ROOMS_ENABLED) return <RoomsOff />;
  return (
    <Suspense fallback={<Loading />}>
      <Game params={params} />
    </Suspense>
  );
}

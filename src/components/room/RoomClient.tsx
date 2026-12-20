'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Screen } from '@/components/ui/Screen';
import { track } from '@/lib/analytics';
import { useRoom } from '@/lib/realtime/useRoom';
import { JoinForm } from './JoinForm';
import { Lobby } from './Lobby';
import { RoomError, type RoomErrorKind } from './RoomError';

const JOIN_ERRORS: Record<string, string> = {
  room_full: 'This crew just filled up.',
  in_progress: 'The game just started without you.',
  bad_nickname: 'Pick a nickname first.',
  offline: "You're offline. Try again.",
};

export function errorKind(error?: string): RoomErrorKind {
  return error === 'not_found' || error === 'expired' || error === 'room_full' || error === 'in_progress' || error === 'offline' ? error : 'unknown';
}

export function Loading() {
  return (
    <Screen tone="pine" className="items-center justify-center">
      <p role="status" className="font-display text-2xl font-black">Loading the room…</p>
    </Screen>
  );
}

/** /room/{code}: join in place, lobby, then hand over to the game screen. */
export function RoomClient({ code }: { code: string }) {
  const room = useRoom(code);
  const router = useRouter();
  const status = room.state?.status;

  useEffect(() => {
    if (room.status === 'ready' && (status === 'in_progress' || status === 'completed')) router.replace(`/room/${code}/game`);
  }, [room.status, status, code, router]);

  if (room.status === 'loading') return <Loading />;
  if (room.status === 'error') {
    if (room.error === 'unauthorised' && room.joinInfo) {
      if (!room.joinInfo.canJoin) return <RoomError kind={room.joinInfo.reason ?? 'in_progress'} />;
      return (
        <Screen tone="violet">
          <JoinForm
            roomName={room.joinInfo.name}
            playerCount={room.joinInfo.playerCount}
            onJoin={async (nickname, avatar) => {
              const err = await room.join(nickname, avatar);
              if (!err) track('room_joined', { mode: room.joinInfo?.mode ?? 'friends' });
              return err ? (JOIN_ERRORS[err] ?? 'Could not join. Try again.') : null;
            }}
          />
        </Screen>
      );
    }
    return <RoomError kind={errorKind(room.error)} onRetry={() => void room.refetch()} />;
  }
  if (status === 'expired') return <RoomError kind="expired" />;
  if (!room.state || !room.meId || status !== 'waiting') return <Loading />;
  return (
    <Screen tone="pine">
      <Lobby
        state={room.state}
        meId={room.meId}
        name={room.name ?? 'Detty Crew'}
        code={code}
        pending={room.pending}
        onStart={() => void room.act('START')}
        onLeave={async () => {
          await room.act('LEAVE');
          router.push('/');
        }}
      />
    </Screen>
  );
}

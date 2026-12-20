import Link from 'next/link';
import { buttonClasses } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';

export type RoomErrorKind = 'not_found' | 'expired' | 'room_full' | 'in_progress' | 'offline' | 'unknown';

const COPY: Record<RoomErrorKind, { title: string; body: string }> = {
  not_found: { title: 'No room with that code.', body: 'Check the code with whoever invited you, or start your own crew.' },
  expired: { title: 'This room has closed.', body: 'Rooms last 24 hours. Start a fresh one and bring the crew back.' },
  room_full: { title: 'This crew is full.', body: 'The room has no spaces left. Start your own room or play solo.' },
  in_progress: { title: 'This game already started.', body: 'They started without you. Catch the next round, or start your own room.' },
  offline: { title: "You're offline.", body: 'Check your connection and try again. Your spot in the room is safe.' },
  unknown: { title: 'Something went wrong.', body: 'Give it another go in a moment.' },
};

/** Branded error screen with a way forward. */
export function RoomError({ kind, onRetry }: { kind: RoomErrorKind; onRetry?: () => void }) {
  const { title, body } = COPY[kind];
  return (
    <Screen tone="cherry" className="justify-center gap-6">
      <div role="alert" data-testid="room-error" className="flex flex-col gap-3">
        <h1 className="font-display text-5xl font-black leading-[0.9] tracking-tight">{title}</h1>
        <p className="text-lg">{body}</p>
      </div>
      <div className="flex flex-col gap-4">
        {(kind === 'offline' || kind === 'unknown') && onRetry ? (
          <button type="button" onClick={onRetry} className={buttonClasses('primary', 'lg')}>Try again</button>
        ) : (
          <>
            <Link href="/room/create" className={buttonClasses('primary', 'lg')}>Create a room</Link>
            <Link href="/play" className={buttonClasses('secondary', 'md')}>Play solo</Link>
          </>
        )}
      </div>
    </Screen>
  );
}

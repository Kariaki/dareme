'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { DARES } from '@/content/dares';
import { Screen } from '@/components/ui/Screen';
import { Button } from '@/components/ui/Button';
import { track } from '@/lib/analytics';
import { useRoom } from '@/lib/realtime/useRoom';
import { errorKind, Loading } from './RoomClient';
import { RoomError } from './RoomError';
import { Scoreboard } from './Scoreboard';
import { TurnStage } from './TurnStage';

const GAME_OVER_MS = 2_000;

/** /room/{code}/game: synced turns on every phone, then game over → results. */
export function GameClient({ code }: { code: string }) {
  const room = useRoom(code);
  const router = useRouter();
  const status = room.state?.status;
  const sessionId = room.state?.id;
  const tracked = useRef(false);

  useEffect(() => {
    if (room.status === 'ready' && status === 'waiting') router.replace(`/room/${code}`);
    if (room.status === 'error' && room.error === 'unauthorised') router.replace(`/room/${code}`);
  }, [room.status, room.error, status, code, router]);

  useEffect(() => {
    if (status !== 'completed' || !sessionId) return;
    if (!tracked.current) {
      tracked.current = true;
      track('game_completed', { mode: room.state?.config.mode ?? 'friends', rounds: room.state?.config.rounds ?? 5 });
    }
    const id = setTimeout(() => router.push(`/results/${sessionId}`), GAME_OVER_MS);
    return () => clearTimeout(id);
  }, [status, sessionId, router, room.state?.config.mode, room.state?.config.rounds]);

  if (room.status === 'loading') return <Loading />;
  if (room.status === 'error') return <RoomError kind={errorKind(room.error)} onRetry={() => void room.refetch()} />;
  const { state, meId } = room;
  if (!state || !meId) return <Loading />;

  if (status === 'expired') return <RoomError kind="expired" />;
  if (status === 'completed') {
    return (
      <Screen tone="violet" className="justify-center gap-6">
        <div data-testid="game-over" className="flex flex-col gap-3">
          <h1 className="font-display text-5xl font-black leading-[0.9]">The dares are over. The evidence is in.</h1>
          <p className="text-lg">Let&apos;s talk about your December personality.</p>
        </div>
        <Scoreboard state={state} />
        <Button size="lg" onClick={() => router.push(`/results/${state.id}`)}>See results</Button>
      </Screen>
    );
  }
  if (status !== 'in_progress') return <Loading />;

  return (
    <Screen tone="ink" className="gap-4 py-6">
      <TurnStage
        state={state}
        meId={meId}
        dares={DARES}
        pending={room.pending}
        stalled={room.stalled}
        onAction={(type) => {
          if (type === 'ACCEPT') track('dare_accepted', { mode: state.config.mode });
          if (type === 'COMPLETE') track('dare_completed', { mode: state.config.mode });
          if (type === 'SKIP') track('dare_skipped', { mode: state.config.mode });
          void room.act(type);
        }}
        onHostSkip={() => void room.act('HOST_SKIP')}
      />
      <details className="rounded-2xl bg-cream/10 p-3">
        <summary className="cursor-pointer font-display font-black">Scores</summary>
        <Scoreboard state={state} />
      </details>
      {room.actionError && room.actionError !== 'stale_turn' && (
        <p role="status" className="text-sm text-yellow">
          {room.actionError === 'offline' ? "Didn't send. Tap again." : "That didn't go through. Try again."}
        </p>
      )}
    </Screen>
  );
}

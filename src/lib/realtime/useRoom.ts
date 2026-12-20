'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DARES } from '@/content/dares';
import type { AvatarId, ClientActionType, GameState, Mode } from '@/engine/types';
import { ensureSession } from '@/lib/auth/ensureSession';
import { createBrowserClient } from '@/lib/supabase/browser';
import type { RoomError } from '@/lib/rooms/repo';
import { isStalled } from '@/lib/rooms/stall';

export const POLL_MS = 10_000;
export const HEARTBEAT_MS = 20_000;

export type UseRoomError = RoomError | 'offline' | 'unknown';
export interface JoinInfo { canJoin: boolean; reason?: 'room_full' | 'in_progress'; name: string; mode: Mode; playerCount: number }

export interface UseRoom {
  status: 'loading' | 'ready' | 'error';
  error?: UseRoomError;
  state?: GameState;
  version?: number;
  meId?: string;
  name?: string;
  joinInfo?: JoinInfo;
  pending: boolean;
  stalled: boolean;
  actionError?: UseRoomError;
  act(type: ClientActionType, opts?: { turnId?: string }): Promise<void>;
  join(nickname: string, avatar: AvatarId): Promise<UseRoomError | null>;
  refetch(): Promise<void>;
}

interface Snapshot { state: GameState; version: number; meId: string; name: string }

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * The live room on this phone. Loads once, then follows Supabase Realtime updates to
 * `game_sessions` (newer versions only). If the channel isn't subscribed it polls every 10 s.
 * Heartbeats every 20 s and whenever the tab comes back to the front (then refetches), so a
 * WhatsApp detour or a phone lock never loses the game.
 */
export function useRoom(code: string): UseRoom {
  const [snap, setSnap] = useState<Snapshot>();
  const [status, setStatus] = useState<UseRoom['status']>('loading');
  const [error, setError] = useState<UseRoomError>();
  const [joinInfo, setJoinInfo] = useState<JoinInfo>();
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState<UseRoomError>();
  const [now, setNow] = useState(0); // set from effects only (no clock reads during render/prerender)

  const versionRef = useRef(-1);
  const [offset, setOffset] = useState(0); // server clock − phone clock
  const channelUp = useRef(false);
  const snapRef = useRef<Snapshot | undefined>(undefined);
  const memberRef = useRef(false);

  const apply = useCallback((next: Partial<Snapshot> & { state: GameState; version: number }, serverNow?: unknown) => {
    if (typeof serverNow === 'number') setOffset(serverNow - Date.now());
    if (next.version <= versionRef.current) return;
    versionRef.current = next.version;
    const merged: Snapshot = { meId: snapRef.current?.meId ?? '', name: snapRef.current?.name ?? '', ...next };
    snapRef.current = merged;
    setSnap(merged);
  }, []);

  const refetch = useCallback(async () => {
    let res: Response;
    try {
      await ensureSession();
      res = await fetch(`/api/rooms/${code}`, { cache: 'no-store' });
    } catch {
      if (!snapRef.current) {
        setStatus('error');
        setError('offline');
      }
      return;
    }
    const body = await readJson(res);
    if (res.ok) {
      memberRef.current = true;
      apply(body as unknown as Snapshot, body.now);
      setStatus('ready');
      setError(undefined);
      setJoinInfo(undefined);
      return;
    }
    const authoritative = typeof body.error === 'string' && [403, 404, 410].includes(res.status);
    // Mid-game, a 5xx / 401 / HTML error page is a hiccup: keep the room on screen and retry later.
    if (snapRef.current && !authoritative) return;
    memberRef.current = false;
    setStatus('error');
    setError(authoritative ? (body.error as RoomError) : 'unknown');
    if (res.status === 403 && 'canJoin' in body) setJoinInfo(body as unknown as JoinInfo);
  }, [code, apply]);

  const beat = useCallback(async () => {
    if (!memberRef.current) return;
    try {
      const res = await fetch(`/api/rooms/${code}/heartbeat`, { method: 'POST' });
      if (!res.ok) return;
      const body = await readJson(res);
      apply(body as unknown as Snapshot, body.now);
    } catch {
      // offline for a moment: the next beat or refetch catches up
    }
  }, [code, apply]);

  // Initial load.
  useEffect(() => {
    void Promise.resolve().then(refetch);
  }, [refetch]);

  // Realtime subscription, once we know the session id.
  const sessionId = snap?.state.id;
  useEffect(() => {
    if (!sessionId) return;
    const supabase = createBrowserClient();
    const channel = supabase
      .channel(`room:${sessionId}`)
      .on(
        'postgres_changes' as never,
        { event: 'UPDATE', schema: 'public', table: 'game_sessions', filter: `id=eq.${sessionId}` },
        (payload: { new?: { state?: GameState; version?: number } }) => {
          const row = payload.new;
          if (row?.state && typeof row.version === 'number') apply({ state: row.state, version: row.version });
        },
      )
      .subscribe((s: string) => {
        const up = s === 'SUBSCRIBED';
        // Catch anything that changed while the channel was (re)connecting.
        if (up && !channelUp.current) void refetch();
        channelUp.current = up;
      });
    return () => {
      channelUp.current = false;
      void supabase.removeChannel(channel);
    };
  }, [sessionId, apply, refetch]);

  // Polling fallback while the channel is down.
  useEffect(() => {
    const id = setInterval(() => {
      if (!channelUp.current) void refetch();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [refetch]);

  // Heartbeat + catch-up when the phone comes back.
  useEffect(() => {
    if (status !== 'ready') return;
    const id = setInterval(() => void beat(), HEARTBEAT_MS);
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      void beat();
      void refetch();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [status, beat, refetch]);

  // A ticking clock (server time) so `stalled` flips without any new event.
  const running = snap?.state.status === 'in_progress';
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [running]);

  const act = useCallback(
    async (type: ClientActionType, opts?: { turnId?: string }) => {
      const turnId = opts?.turnId ?? (type === 'START' || type === 'LEAVE' ? undefined : snapRef.current?.state.turns.at(-1)?.id);
      setPending(true);
      setActionError(undefined);
      try {
        const res = await fetch(`/api/rooms/${code}/action`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(turnId ? { type, turnId } : { type }),
        });
        const body = await readJson(res);
        if (res.ok) {
          apply(body as unknown as Snapshot, body.now);
        } else if (res.status === 409) {
          if (body.error !== 'stale_turn') setActionError(body.error as RoomError);
          await refetch(); // someone else moved first: show the fresh state
        } else {
          setActionError((body.error as RoomError) ?? 'invalid_transition');
        }
      } catch {
        setActionError('offline');
      } finally {
        setPending(false);
      }
    },
    [code, apply, refetch],
  );

  const join = useCallback(
    async (nickname: string, avatar: AvatarId): Promise<UseRoomError | null> => {
      try {
        await ensureSession();
        const res = await fetch(`/api/rooms/${code}/join`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ nickname, avatar }),
        });
        if (!res.ok) return ((await readJson(res)).error as RoomError) ?? 'not_found';
        await refetch();
        return null;
      } catch {
        return 'offline';
      }
    },
    [code, refetch],
  );

  const state = snap?.state;
  const stalled = state && now > 0 ? isStalled(state, DARES, now + offset) : false;

  return { status, error, state, version: snap?.version, meId: snap?.meId, name: snap?.name, joinInfo, pending, stalled, actionError, act, join, refetch };
}

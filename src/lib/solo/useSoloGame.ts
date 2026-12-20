'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { applyAction, computeAllResults, currentTurn } from '@/engine';
import { saveSoloResults } from '@/lib/results';
import { track } from '@/lib/analytics';
import { loadSoloGame, saveSoloGame, soloDares, SOLO_PLAYER_ID } from './store';
import type { GameState } from '@/engine/types';

export type SoloActionType = 'REVEAL' | 'ACCEPT' | 'COMPLETE' | 'SKIP' | 'TIME_UP';

const EVENT: Partial<Record<SoloActionType, 'dare_accepted' | 'dare_completed' | 'dare_skipped'>> = {
  ACCEPT: 'dare_accepted',
  COMPLETE: 'dare_completed',
  SKIP: 'dare_skipped',
};

export function useSoloGame(id: string): {
  state: GameState | null;
  status: 'loading' | 'ready' | 'missing';
  act(type: SoloActionType): void;
} {
  const [state, setState] = useState<GameState | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');
  // The latest state, read synchronously so two rapid acts never apply to the same snapshot.
  const ref = useRef<GameState | null>(null);

  useEffect(() => {
    const loaded = loadSoloGame(id);
    ref.current = loaded;
    setState(loaded);
    setStatus(loaded ? 'ready' : 'missing');
  }, [id]);

  const act = useCallback(
    (type: SoloActionType) => {
      const prev = ref.current;
      if (!prev) return;
      const turn = currentTurn(prev);
      if (!turn) return;
      const dares = soloDares(prev.id);
      const res = applyAction(prev, { type, by: SOLO_PLAYER_ID, turnId: turn.id }, Date.now(), dares);
      if (!res.ok) return; // stale or illegal: the screen already shows the true state
      const next = res.state;
      ref.current = next;
      saveSoloGame(next);
      setState(next);
      const ev = EVENT[type];
      if (ev) track(ev, { mode: next.config.mode, difficulty: next.config.difficulty });
      if (next.status === 'completed' && prev.status !== 'completed') {
        saveSoloResults({
          sessionId: next.id,
          mode: next.config.mode,
          config: next.config,
          meId: SOLO_PLAYER_ID,
          results: computeAllResults(next, dares),
          finishedAt: next.updatedAt,
        });
        track('game_completed', { mode: next.config.mode, rounds: next.config.rounds, difficulty: next.config.difficulty });
      }
    },
    [],
  );

  return { state, status, act };
}

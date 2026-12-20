'use client';
import { useCallback, useSyncExternalStore } from 'react';
import { applyAction, computeAllResults, currentTurn } from '@/engine';
import { saveSoloResults } from '@/lib/results';
import { track } from '@/lib/analytics';
import { loadSoloGame, saveSoloGame, soloDares, subscribeSoloGames, SOLO_PLAYER_ID } from './store';
import type { GameState } from '@/engine/types';

export type SoloActionType = 'REVEAL' | 'ACCEPT' | 'COMPLETE' | 'SKIP' | 'TIME_UP';

const EVENT: Partial<Record<SoloActionType, 'dare_accepted' | 'dare_completed' | 'dare_skipped'>> = {
  ACCEPT: 'dare_accepted',
  COMPLETE: 'dare_completed',
  SKIP: 'dare_skipped',
};

const serverSnapshot = () => undefined;

/**
 * A solo game saved on this phone. The saved copy is the source of truth and is read
 * synchronously on every action, so a double tap applies to the new state and is rejected.
 */
export function useSoloGame(id: string): {
  state: GameState | null;
  status: 'loading' | 'ready' | 'missing';
  act(type: SoloActionType): void;
} {
  const snapshot = useSyncExternalStore<GameState | null | undefined>(subscribeSoloGames, () => loadSoloGame(id), serverSnapshot);

  const act = useCallback(
    (type: SoloActionType) => {
      const prev = loadSoloGame(id);
      if (!prev) return;
      const turn = currentTurn(prev);
      if (!turn) return;
      const dares = soloDares(prev.id);
      const res = applyAction(prev, { type, by: SOLO_PLAYER_ID, turnId: turn.id }, Date.now(), dares);
      if (!res.ok) return; // stale or illegal: the screen already shows the true state
      const next = res.state;
      if (next.status === 'completed') {
        // Results first, so the recap can open as soon as the game shows as finished.
        saveSoloResults({
          sessionId: next.id,
          mode: next.config.mode,
          config: next.config,
          meId: SOLO_PLAYER_ID,
          results: computeAllResults(next, dares),
          finishedAt: next.updatedAt,
        });
      }
      saveSoloGame(next);
      const ev = EVENT[type];
      if (ev) track(ev, { mode: next.config.mode, difficulty: next.config.difficulty });
      if (next.status === 'completed') {
        track('game_completed', { mode: next.config.mode, rounds: next.config.rounds, difficulty: next.config.difficulty });
      }
    },
    [id],
  );

  const status = snapshot === undefined ? 'loading' : snapshot ? 'ready' : 'missing';
  return { state: snapshot ?? null, status, act };
}

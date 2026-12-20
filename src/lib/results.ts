import type { GameConfig, Mode, PlayerResult } from '@/engine/types';

export interface ResultsBundle {
  sessionId: string;
  mode: Mode;
  config: GameConfig;
  meId: string;
  results: PlayerResult[];
  finishedAt: number;
}

const key = (id: string) => `dareme:results:${id}`;

export function saveSoloResults(b: ResultsBundle): void {
  try {
    localStorage.setItem(key(b.sessionId), JSON.stringify(b));
  } catch {
    // Storage full or blocked (private mode): results still show this visit.
  }
}

/** Solo results from this phone first, otherwise a room's results from the server. */
export async function loadResults(sessionId: string): Promise<ResultsBundle | null> {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key(sessionId)) : null;
    if (raw) return JSON.parse(raw) as ResultsBundle;
  } catch {
    // fall through to the server
  }
  try {
    const res = await fetch(`/api/results/${encodeURIComponent(sessionId)}`, { credentials: 'same-origin' });
    if (!res.ok) return null;
    return (await res.json()) as ResultsBundle;
  } catch {
    return null;
  }
}

import { applyAction, createGame } from '@/engine';
import { GameStateSchema } from '@/engine/schemas';
import { DARES } from '@/content/dares';
import type { AvatarId, Dare, GameConfig, GameState } from '@/engine/types';

const gameKey = (id: string) => `dareme:game:${id}`;
const poolKey = (id: string) => `dareme:pool:${id}`;
const CURRENT = 'dareme:current';
export const SOLO_PLAYER_ID = 'me';

/**
 * The engine needs 2+ players for a `family` game, so a solo family game runs as a `solo`
 * game drawn from the family-safe pool only. The pool choice is stored beside the game.
 */
function familyDares(): Dare[] {
  return DARES.filter((d) => d.modes.includes('family') && d.modes.includes('solo'));
}

export function soloDares(id: string): Dare[] {
  try {
    if (localStorage.getItem(poolKey(id)) === 'family') return familyDares();
  } catch {
    // storage blocked: default pool
  }
  return DARES;
}

function randomSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] | 0;
}

export function startSoloGame(input: { config: GameConfig; nickname: string; avatar: AvatarId }): GameState {
  const family = input.config.mode === 'family';
  const config: GameConfig = { ...input.config, mode: 'solo' };
  const id = crypto.randomUUID();
  const now = Date.now();
  if (family) {
    try {
      localStorage.setItem(poolKey(id), 'family');
    } catch {
      // ignore
    }
  }
  const created = createGame({
    id,
    config,
    host: { id: SOLO_PLAYER_ID, nickname: input.nickname, avatar: input.avatar },
    seed: randomSeed(),
    now,
  });
  const started = applyAction(created, { type: 'START', by: SOLO_PLAYER_ID }, now, soloDares(id));
  if (!started.ok) throw new Error(`Could not start solo game: ${started.error}`);
  saveSoloGame(started.state);
  return started.state;
}

export function saveSoloGame(state: GameState): void {
  try {
    localStorage.setItem(gameKey(state.id), JSON.stringify(state));
    localStorage.setItem(CURRENT, state.id);
  } catch {
    // Storage full or blocked (private mode): the game still plays this visit.
  }
}

export function loadSoloGame(id: string): GameState | null {
  try {
    const raw = localStorage.getItem(gameKey(id));
    if (!raw) return null;
    const parsed = GameStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** The id of the last solo game played on this phone, if it is still unfinished. */
export function currentSoloGameId(): string | null {
  try {
    const id = localStorage.getItem(CURRENT);
    if (!id) return null;
    const s = loadSoloGame(id);
    return s && s.status === 'in_progress' ? id : null;
  } catch {
    return null;
  }
}

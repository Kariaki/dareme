import { applyAction, createGame } from '@/engine';
import { GameStateSchema } from '@/engine/schemas';
import { DARES } from '@/content/dares';
import type { AvatarId, Dare, GameConfig, GameState } from '@/engine/types';

const gameKey = (id: string) => `dareme:game:${id}`;
const poolKey = (id: string) => `dareme:pool:${id}`;
const CURRENT = 'dareme:current';
export const SOLO_PLAYER_ID = 'me';

/**
 * Older engines need 2+ players for a `family` game. Then a solo family game runs as a `solo`
 * game drawn from the family-safe pool only, and the pool choice is stored beside the game.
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
  const id = crypto.randomUUID();
  const now = Date.now();
  const seed = randomSeed();
  const host = { id: SOLO_PLAYER_ID, nickname: input.nickname, avatar: input.avatar };
  const begin = (config: GameConfig) =>
    applyAction(createGame({ id, config, host, seed, now }), { type: 'START', by: SOLO_PLAYER_ID }, now, soloDares(id));

  let started = begin(input.config);
  if (!started.ok && started.error === 'too_few_players' && input.config.mode === 'family') {
    // Engine without one-player family games: play as solo, drawing from the family pool only.
    try {
      localStorage.setItem(poolKey(id), 'family');
    } catch {
      // ignore
    }
    started = begin({ ...input.config, mode: 'solo' });
  }
  if (!started.ok) throw new Error(`Could not start solo game: ${started.error}`);
  saveSoloGame(started.state);
  return started.state;
}

// In-memory copy, so the game keeps working this visit even when storage is blocked or full,
// and so readers get the same object until the game changes.
const memory = new Map<string, { raw: string | null; state: GameState | null }>();
const listeners = new Set<() => void>();

export function subscribeSoloGames(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => { if (!e.key || e.key.startsWith('dareme:game:')) listener(); };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

function parse(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const parsed = GameStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveSoloGame(state: GameState): void {
  const raw = JSON.stringify(state);
  memory.set(state.id, { raw, state });
  try {
    localStorage.setItem(gameKey(state.id), raw);
    localStorage.setItem(CURRENT, state.id);
  } catch {
    // Storage full or blocked (private mode): the game still plays this visit.
  }
  listeners.forEach((l) => l());
}

/** Validated game from this phone, or null. Returns the same object until the game changes. */
export function loadSoloGame(id: string): GameState | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(gameKey(id));
  } catch {
    return memory.get(id)?.state ?? null;
  }
  const cached = memory.get(id);
  if (cached && cached.raw === raw) return cached.state;
  if (cached && raw === null && cached.state) return cached.state; // storage refused the write
  const state = parse(raw);
  memory.set(id, { raw, state });
  return state;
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

/** Test helper: forget the in-memory copies, as a page reload would. */
export const _forgetMemory = () => memory.clear();

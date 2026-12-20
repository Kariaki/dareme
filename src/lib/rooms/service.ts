import { applyAction, createGame, sanitiseNickname } from '@/engine';
import { COUPLES_PLAYERS, MAX_PLAYERS, MIN_PLAYERS, ROOM_TTL_MS } from '@/engine/constants';
import type { Action, AvatarId, ClientActionType, GameConfig, GameState } from '@/engine/types';
import { generateCode } from './code';
import type { RoomError, RoomRecord, RoomRepo } from './repo';

export const DEFAULT_ROOM_NAME = 'Detty Crew';
export const ROOM_NAME_MAX = 30;
const CAS_TRIES = 3;
const CODE_TRIES = 5;

export const CLIENT_ACTIONS: readonly ClientActionType[] = ['LEAVE', 'START', 'REVEAL', 'ACCEPT', 'COMPLETE', 'SKIP', 'TIME_UP', 'HOST_SKIP'];

export type ActResult = { ok: true; state: GameState; version: number } | { ok: false; error: RoomError };

const capacity = (c: GameConfig) => (c.mode === 'couples' ? COUPLES_PLAYERS : MAX_PLAYERS);
const activeCount = (s: GameState) => s.players.filter((p) => !p.left).length;
const live = (s: GameState) => s.status === 'waiting' || s.status === 'in_progress';

/** Loads a room; a room past its lifetime is expired (and saved) before it is returned. */
export async function getRoom(repo: RoomRepo, code: string, now: number): Promise<RoomRecord | null> {
  for (let i = 0; i < CAS_TRIES; i++) {
    const rec = await repo.getByCode(code);
    if (!rec) return null;
    if (now <= rec.expiresAt || !live(rec.state)) return rec;
    const res = applyAction(rec.state, { type: 'EXPIRE' }, now);
    if (!res.ok) return rec;
    const saved = await repo.saveState(rec.sessionId, res.state, rec.version);
    if (saved.ok) return { ...rec, state: res.state, version: saved.version };
  }
  return repo.getByCode(code);
}

/**
 * Read-modify-write with compare-and-set. `plan` returns the actions to apply to the fresh state
 * (or an error). On a version conflict the room is reloaded and the plan re-run.
 */
export async function mutate(
  repo: RoomRepo,
  code: string,
  now: number,
  plan: (rec: RoomRecord) => Promise<Action[] | { error: RoomError }> | Action[] | { error: RoomError },
  opts: { keepUpdatedAt?: boolean } = {},
): Promise<ActResult> {
  for (let i = 0; i < CAS_TRIES; i++) {
    const rec = await getRoom(repo, code, now);
    if (!rec) return { ok: false, error: 'not_found' };
    const actions = await plan(rec);
    if (!Array.isArray(actions)) return { ok: false, error: actions.error };
    if (actions.length === 0) return { ok: true, state: rec.state, version: rec.version };
    let state = rec.state;
    for (const a of actions) {
      const res = applyAction(state, a, now);
      if (!res.ok) return { ok: false, error: res.error };
      state = res.state;
    }
    // Presence bookkeeping is not a game move: keep updatedAt so idle/stall clocks aren't reset.
    if (opts.keepUpdatedAt) state = { ...state, updatedAt: rec.state.updatedAt };
    const saved = await repo.saveState(rec.sessionId, state, rec.version);
    if (saved.ok) {
      if (state.status === 'completed' && rec.state.status !== 'completed') {
        try {
          await repo.recordTurnsAndResults(rec.sessionId, state);
        } catch (e) {
          console.error('recordTurnsAndResults failed', e); // the live game is already saved
        }
      }
      return { ok: true, state, version: saved.version };
    }
  }
  return { ok: false, error: 'stale_turn' };
}

export async function createRoom(
  repo: RoomRepo,
  input: { ownerId: string; name: string; config: GameConfig; nickname: string; avatar: AvatarId },
  now: number,
): Promise<{ code: string; playerId: string } | { error: RoomError }> {
  if (input.config.mode === 'solo') return { error: 'invalid_transition' };
  const nickname = sanitiseNickname(input.nickname);
  if (!nickname) return { error: 'bad_nickname' };
  const name = sanitiseNickname(input.name, ROOM_NAME_MAX) ?? DEFAULT_ROOM_NAME;
  const playerId = crypto.randomUUID();
  const state = createGame({
    id: crypto.randomUUID(),
    config: input.config,
    host: { id: playerId, nickname, avatar: input.avatar },
    seed: Math.floor(Math.random() * 0x7fffffff),
    now,
  });
  for (let i = 0; i < CODE_TRIES; i++) {
    const code = generateCode(Math.random);
    const rec = await repo.insertRoom({ code, name, mode: input.config.mode, expiresAt: now + ROOM_TTL_MS, state }, { ownerId: input.ownerId });
    if (rec === 'code_taken') continue;
    await repo.touch(rec.roomId, playerId, now);
    return { code, playerId };
  }
  throw new Error('could not find a free room code');
}

export async function joinRoom(
  repo: RoomRepo,
  input: { code: string; ownerId: string; nickname: string; avatar: AvatarId },
  now: number,
): Promise<{ playerId: string } | { error: RoomError }> {
  let playerId: string | null = null;
  let roomId = '';
  const res = await mutate(repo, input.code, now, async (rec) => {
    roomId = rec.roomId;
    const s = rec.state;
    if (s.status === 'expired') return { error: 'expired' };
    playerId = await repo.findPlayerId(rec.roomId, input.ownerId);
    const slot = playerId ? s.players.find((p) => p.id === playerId) : undefined;
    if (slot && !slot.left) {
      // Returning device: just reconnect.
      return slot.connected ? [] : [{ type: 'SET_CONNECTED', playerId: slot.id, connected: true }];
    }
    if (s.status !== 'waiting') return { error: 'in_progress' };
    if (activeCount(s) >= capacity(s.config)) return { error: 'room_full' };
    const nickname = sanitiseNickname(input.nickname);
    if (!nickname) return { error: 'bad_nickname' };
    playerId ??= await repo.insertPlayer(rec.roomId, input.ownerId, nickname, input.avatar);
    return [{ type: 'JOIN', player: { id: playerId, nickname, avatar: input.avatar } }];
  });
  if (!res.ok) return { error: res.error === 'not_waiting' ? 'in_progress' : res.error };
  await repo.touch(roomId, playerId!, now);
  return { playerId: playerId! };
}

export async function act(
  repo: RoomRepo,
  input: { code: string; ownerId: string; action: { type: ClientActionType; turnId?: string } },
  now: number,
): Promise<ActResult> {
  const { type, turnId } = input.action;
  if (!CLIENT_ACTIONS.includes(type)) return { ok: false, error: 'unauthorised' };
  return mutate(repo, input.code, now, async (rec) => {
    if (rec.state.status === 'expired') return { error: 'expired' };
    const by = await repo.findPlayerId(rec.roomId, input.ownerId);
    if (!by || !rec.state.players.some((p) => p.id === by)) return { error: 'unauthorised' };
    // The engine lets Family start with one player (family solo on one phone); a room always needs two.
    if (type === 'START' && activeCount(rec.state) < MIN_PLAYERS) return { error: 'too_few_players' };
    if (type === 'START' || type === 'LEAVE') return [{ type, by }];
    if (!turnId) return { error: 'invalid_transition' };
    return [{ type, by, turnId }];
  });
}

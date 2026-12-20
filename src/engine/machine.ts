import { COUPLES_PLAYERS, MAX_PLAYERS, MIN_PLAYERS, POINTS } from './constants';
import { sanitiseNickname } from './nickname';
import { pickDare } from './select';
import { DARES } from '@/content/dares';
import type { Action, ApplyResult, AvatarId, Dare, EngineError, GameConfig, GameState, PlayerSlot, Turn, TurnStatus } from './types';

export function createGame(input: {
  id: string;
  config: GameConfig;
  host: { id: string; nickname: string; avatar: AvatarId };
  seed: number;
  now: number;
}): GameState {
  const { id, config, host, seed, now } = input;
  return {
    v: 1,
    id,
    config,
    seed: seed | 0,
    rng: seed | 0,
    hostId: host.id,
    status: 'waiting',
    players: [{ id: host.id, nickname: sanitiseNickname(host.nickname) ?? 'Player', avatar: host.avatar, joinOrder: 0, connected: true, left: false }],
    round: 0,
    turns: [],
    tally: { [host.id]: { score: 0, currentStreak: 0, longestStreak: 0 } },
    usedDareIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

/** The turn being played, or null when the game isn't running. */
export function currentTurn(state: GameState): Turn | null {
  if (state.status !== 'in_progress') return null;
  return state.turns.at(-1) ?? null;
}

const activePlayers = (s: GameState): PlayerSlot[] =>
  s.players.filter((p) => !p.left).sort((a, b) => a.joinOrder - b.joinOrder);

const capacity = (c: GameConfig) => (c.mode === 'couples' ? COUPLES_PLAYERS : c.mode === 'solo' ? 1 : MAX_PLAYERS);
// Family can be played solo ("Just me") or in a room, so it starts with one player.
const minToStart = (c: GameConfig) =>
  c.mode === 'solo' || c.mode === 'family' ? 1 : c.mode === 'couples' ? COUPLES_PLAYERS : MIN_PLAYERS;

const fail = (error: EngineError): ApplyResult => ({ ok: false, error });

function pushTurn(s: GameState, round: number, playerId: string) {
  s.turns.push({
    id: `${round}:${playerId}`, round, playerId, dareId: null, status: 'awaiting_player',
    wasAccepted: false, points: 0, revealedAt: null, resolvedAt: null,
  });
}

/** Move to the next active player after `afterJoinOrder`, or the next round, or finish. */
function advance(s: GameState, afterJoinOrder: number) {
  const active = activePlayers(s);
  if (active.length === 0) {
    s.status = 'completed';
    return;
  }
  const next = active.find((p) => p.joinOrder > afterJoinOrder);
  if (next) return pushTurn(s, s.round, next.id);
  if (s.round >= s.config.rounds) {
    s.status = 'completed';
    return;
  }
  s.round += 1;
  pushTurn(s, s.round, active[0].id);
}

function resolve(s: GameState, turn: Turn, status: Extract<TurnStatus, 'completed' | 'skipped' | 'timed_out'>, now: number, dares: Dare[]) {
  turn.status = status;
  turn.resolvedAt = now;
  const tally = (s.tally[turn.playerId] ??= { score: 0, currentStreak: 0, longestStreak: 0 });
  if (status === 'completed') {
    const dare = dares.find((d) => d.id === turn.dareId);
    turn.points = dare ? POINTS[dare.difficulty] : 0;
    tally.score += turn.points;
    tally.currentStreak += 1;
    tally.longestStreak = Math.max(tally.longestStreak, tally.currentStreak);
  } else {
    turn.points = 0;
    tally.currentStreak = 0;
  }
  const player = s.players.find((p) => p.id === turn.playerId);
  advance(s, player ? player.joinOrder : -1);
}

function transferHostIfNeeded(s: GameState) {
  const host = s.players.find((p) => p.id === s.hostId);
  if (host && !host.left) return;
  const active = activePlayers(s);
  const next = active.find((p) => p.connected) ?? active[0];
  if (next) s.hostId = next.id;
}

const TURN_FROM: Partial<Record<Action['type'], TurnStatus[]>> = {
  REVEAL: ['awaiting_player'],
  ACCEPT: ['revealed'],
  COMPLETE: ['accepted'],
  SKIP: ['revealed', 'accepted'],
  TIME_UP: ['revealed', 'accepted'],
  HOST_SKIP: ['awaiting_player', 'revealed', 'accepted'],
};

export function applyAction(state: GameState, action: Action, now: number, dares: Dare[] = DARES): ApplyResult {
  const s: GameState = structuredClone(state);
  const isActive = (id: string) => s.players.some((p) => p.id === id && !p.left);

  switch (action.type) {
    case 'JOIN': {
      if (s.status !== 'waiting') return fail('not_waiting');
      const existing = s.players.find((p) => p.id === action.player.id);
      if (existing) {
        if (existing.left && activePlayers(s).length >= capacity(s.config)) return fail('room_full');
        existing.connected = true;
        existing.left = false;
        break;
      }
      if (activePlayers(s).length >= capacity(s.config)) return fail('room_full');
      const nickname = sanitiseNickname(action.player.nickname);
      if (!nickname) return fail('bad_nickname');
      const joinOrder = Math.max(-1, ...s.players.map((p) => p.joinOrder)) + 1;
      s.players.push({ id: action.player.id, nickname, avatar: action.player.avatar, joinOrder, connected: true, left: false });
      s.tally[action.player.id] = { score: 0, currentStreak: 0, longestStreak: 0 };
      break;
    }

    case 'LEAVE': {
      const player = s.players.find((p) => p.id === action.by && !p.left);
      if (!player) return fail('unknown_player');
      player.left = true;
      player.connected = false;
      transferHostIfNeeded(s);
      if (s.status === 'waiting') {
        if (activePlayers(s).length === 0) s.status = 'expired';
      } else if (s.status === 'in_progress') {
        const turn = currentTurn(s);
        if (turn && turn.playerId === player.id) resolve(s, turn, 'timed_out', now, dares);
        else if (activePlayers(s).length === 0) s.status = 'completed';
      }
      break;
    }

    case 'SET_CONNECTED': {
      const player = s.players.find((p) => p.id === action.playerId);
      if (!player) return fail('unknown_player');
      player.connected = action.connected;
      break;
    }

    case 'TRANSFER_HOST': {
      if (!isActive(action.to)) return fail('unknown_player');
      s.hostId = action.to;
      break;
    }

    case 'START': {
      if (s.status !== 'waiting') return fail('invalid_transition');
      if (action.by !== s.hostId) return fail('not_host');
      const active = activePlayers(s);
      if (active.length < minToStart(s.config)) return fail('too_few_players');
      s.status = 'in_progress';
      s.round = 1;
      pushTurn(s, 1, active[0].id);
      break;
    }

    case 'REVEAL':
    case 'ACCEPT':
    case 'COMPLETE':
    case 'SKIP':
    case 'TIME_UP':
    case 'HOST_SKIP': {
      if (s.status !== 'in_progress') {
        // A late duplicate for a turn that already happened (e.g. a double tap on the final dare).
        return fail(s.turns.some((t) => t.id === action.turnId) ? 'stale_turn' : 'invalid_transition');
      }
      if (action.type === 'HOST_SKIP' && action.by !== s.hostId) return fail('not_host');
      if (!isActive(action.by)) return fail('unknown_player');
      const turn = currentTurn(s)!;
      if (action.turnId !== turn.id) return fail('stale_turn');
      const mayAct =
        action.type === 'HOST_SKIP' ? true : action.type === 'TIME_UP' ? action.by === turn.playerId || action.by === s.hostId : action.by === turn.playerId;
      if (!mayAct) return fail('not_your_turn');
      if (!TURN_FROM[action.type]!.includes(turn.status)) return fail('invalid_transition');

      if (action.type === 'REVEAL') {
        const pick = pickDare(s, turn.playerId, dares);
        turn.dareId = pick.dareId;
        s.rng = pick.rng;
        s.usedDareIds.push(pick.dareId);
        turn.status = 'revealed';
        turn.revealedAt = now;
      } else if (action.type === 'ACCEPT') {
        turn.status = 'accepted';
        turn.wasAccepted = true;
      } else if (action.type === 'COMPLETE') {
        resolve(s, turn, 'completed', now, dares);
      } else if (action.type === 'SKIP') {
        resolve(s, turn, 'skipped', now, dares);
      } else {
        resolve(s, turn, 'timed_out', now, dares);
      }
      break;
    }

    case 'EXPIRE': {
      if (s.status !== 'waiting' && s.status !== 'in_progress') return fail('invalid_transition');
      s.status = 'expired';
      break;
    }
  }

  s.updatedAt = now;
  return { ok: true, state: s };
}

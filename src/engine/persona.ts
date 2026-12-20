import { MIN_RESOLVED_FOR_PERSONA } from './constants';
import { computeStats } from './stats';
import { DARES } from '@/content/dares';
import type { Dare, GameState, PersonaId, PlayerResult, PlayerStats } from './types';

/** Foundation stub. Track 1 replaces the rules; the signature stays. */
export function choosePersona(stats: PlayerStats): PersonaId {
  return stats.resolved < MIN_RESOLVED_FOR_PERSONA ? 'warming_up' : 'detty_champion';
}

export function computeResult(state: GameState, playerId: string, dares: Dare[] = DARES): PlayerResult {
  const player = state.players.find((p) => p.id === playerId);
  const stats = computeStats(state, playerId, dares);
  return {
    playerId,
    nickname: player?.nickname ?? 'Player',
    avatar: player?.avatar ?? '',
    personaId: choosePersona(stats),
    stats,
  };
}

/** Results for every player who joined, best score first. */
export function computeAllResults(state: GameState, dares: Dare[] = DARES): PlayerResult[] {
  return state.players
    .map((p) => computeResult(state, p.id, dares))
    .sort((a, b) => b.stats.points - a.stats.points || a.nickname.localeCompare(b.nickname));
}

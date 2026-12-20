import { MIN_RESOLVED_FOR_PERSONA } from './constants';
import { computeStats } from './stats';
import { DARES } from '@/content/dares';
import type { Dare, GameState, PersonaId, PlayerResult, PlayerStats } from './types';

/** Persona thresholds (design §7). Rates, not counts, so game length does not change the result. */
export const PERSONA_RULES = {
  chickenBelow: 0.3,
  ministerSkipRate: 0.4,
  ministerAbandonedRate: 0.2,
  menaceChaos: 0.5,
  menaceSpicyChaos: 0.7,
  categoryShare: 0.45,
} as const;

/**
 * Deterministic persona from stats. First matching rule wins; the order is also the tie-break.
 * Category shares are of completed dares (C).
 */
export function choosePersona(stats: PlayerStats): PersonaId {
  const R = PERSONA_RULES;
  const { resolved, completed: C, completedByCategory: cat, completedByDifficulty: diff } = stats;
  if (resolved < MIN_RESOLVED_FOR_PERSONA) return 'warming_up';
  if (C === resolved) return 'fearless_legend';
  if (stats.completionRate < R.chickenBelow) return 'professional_chicken';
  if (stats.skipRate >= R.ministerSkipRate || stats.abandoned / resolved >= R.ministerAbandonedRate) return 'minister_of_excuses';
  // C > 0 from here: completionRate is at least 0.3 and resolved at least 5.
  const share = (n: number) => n / C;
  if (share(diff.chaos) >= R.menaceChaos || (share(diff.spicy + diff.chaos) >= R.menaceSpicyChaos && cat.mischief >= 1)) {
    return 'christmas_menace';
  }
  if (share(cat.performance + cat.creativity) >= R.categoryShare) return 'main_character';
  if (share(cat.mischief + cat.friendship) >= R.categoryShare) return 'group_chat_villain';
  if (share(cat.kindness + cat.festive + cat.family) >= R.categoryShare) return 'santas_favourite';
  return 'detty_champion';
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

import type { PlayerResult } from '@/engine/types';
import { MIN_RESOLVED_FOR_PERSONA } from '@/engine/constants';

/**
 * LOCAL FALLBACK for track 1's `describeResult` (same signature, src/engine/describe.ts).
 * Lead: after track 1 merges, replace this file's body with
 *   `export { describeResult } from '@/engine';`
 * Every number below comes straight from the player's stats.
 */
export function describeResult(result: PlayerResult): { description: string; headline: { value: string; label: string } } {
  const s = result.stats;
  const cat = s.completedByCategory;
  const skipped = s.skipped + s.timedOut;
  const description = `You completed ${s.completed} of ${s.resolved} dares for ${s.points} points.`;
  const h = (value: number | string, label: string) => ({ description, headline: { value: String(value), label } });
  switch (result.personaId) {
    case 'fearless_legend': return h(`${s.completed}/${s.resolved}`, 'dares completed');
    case 'professional_chicken': return h(skipped, skipped === 1 ? 'dare politely declined' : 'dares politely declined');
    case 'minister_of_excuses': return h(skipped, skipped === 1 ? 'creative exit' : 'creative exits');
    case 'christmas_menace':
      return s.completedByDifficulty.chaos > 0
        ? h(s.completedByDifficulty.chaos, 'chaos dares done')
        : h(s.completedByDifficulty.spicy, 'spicy dares done');
    case 'main_character': return h(cat.performance + cat.creativity, 'performances delivered');
    case 'group_chat_villain': return h(cat.mischief + cat.friendship, 'group chat moments');
    case 'santas_favourite': return h(cat.kindness + cat.festive + cat.family, 'wholesome dares done');
    case 'detty_champion': return h(s.longestStreak, 'dares in a row');
    case 'warming_up': return h(`${s.resolved}/${MIN_RESOLVED_FOR_PERSONA}`, 'dares played so far');
  }
}

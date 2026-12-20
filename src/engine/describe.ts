import { MIN_RESOLVED_FOR_PERSONA } from './constants';
import type { PersonaId, PlayerResult, PlayerStats } from './types';

export interface ResultDescription {
  description: string;
  headline: { value: string; label: string };
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Category groups behind the three category personas (design §7). */
function groups(s: PlayerStats) {
  const c = s.completedByCategory;
  return {
    spotlight: c.performance + c.creativity,
    villain: c.mischief + c.friendship,
    santa: c.kindness + c.festive + c.family,
  };
}

function sentence(id: PersonaId, s: PlayerStats): string {
  const done = `${s.completed} of ${s.resolved} dares done`;
  const passes = s.skipped + s.timedOut;
  const g = groups(s);
  switch (id) {
    case 'warming_up': {
      const left = MIN_RESOLVED_FOR_PERSONA - s.resolved;
      return `${s.resolved} of ${MIN_RESOLVED_FOR_PERSONA} dares played. Play ${plural(left, 'more dare')} to unlock your persona.`;
    }
    case 'fearless_legend':
      return `${done}. Not a single pass. December should be worried.`;
    case 'professional_chicken':
      return `${plural(passes, 'pass', 'passes')}, zero regrets. ${done}, on your own terms.`;
    case 'minister_of_excuses':
      return `${plural(passes, 'pass', 'passes')} and a reason ready for every one. ${done}.`;
    case 'christmas_menace': {
      const { chaos, spicy } = s.completedByDifficulty;
      const heat = chaos * 2 >= s.completed ? `${chaos} of them Chaos` : `${spicy + chaos} of them Spicy or Chaos`;
      return `${done}, ${heat}. The group chat has questions.`;
    }
    case 'main_character':
      return `${plural(g.spotlight, 'performance or creativity dare')} done. The spotlight found you, as usual.`;
    case 'group_chat_villain':
      return `${plural(g.villain, 'mischief or friendship dare')} done. Everyone is talking about you.`;
    case 'santas_favourite':
      return `${plural(g.santa, 'kind, festive or family dare')} done. Santa has made a note.`;
    case 'detty_champion':
      return `${done} for ${s.points} points. A proper all-rounder.`;
  }
}

function headline(id: PersonaId, s: PlayerStats): ResultDescription['headline'] {
  const g = groups(s);
  switch (id) {
    case 'warming_up':
      return { value: `${s.resolved}/${MIN_RESOLVED_FOR_PERSONA}`, label: 'dares to unlock a persona' };
    case 'professional_chicken':
    case 'minister_of_excuses':
      return { value: String(s.skipped + s.timedOut), label: 'dares passed' };
    case 'main_character':
      return { value: String(g.spotlight), label: 'performance and creativity dares' };
    case 'group_chat_villain':
      return { value: String(g.villain), label: 'mischief and friendship dares' };
    case 'santas_favourite':
      return { value: String(g.santa), label: 'kind, festive and family dares' };
    default:
      return { value: `${s.completed}/${s.resolved}`, label: 'dares done' };
  }
}

/** Result copy built only from the player's real numbers: no invented percentages or comparisons. */
export function describeResult(result: PlayerResult): ResultDescription {
  const s = result.stats;
  const rank = s.rank !== null && s.playerCount > 1 ? ` Ranked ${s.rank} of ${s.playerCount} in the room.` : '';
  return { description: sentence(result.personaId, s) + rank, headline: headline(result.personaId, s) };
}

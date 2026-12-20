import { CATEGORIES } from '@/engine/constants';
import { PERSONAS } from '@/engine/personas';
import type { Category, PersonaId, PlayerResult } from '@/engine/types';
import type { ResultsBundle } from '@/lib/results';
import { describeResult } from './describe';

export type SlideSpec =
  | { kind: 'intro'; nickname: string }
  | { kind: 'completion'; completed: number; resolved: number; line: string }
  | { kind: 'category'; favourite: Category; bars: { category: Category; count: number }[] }
  | { kind: 'behaviour'; longestStreak: number; passes: number }
  | { kind: 'crew'; rank: number | null; playerCount: number; topScorer: { nickname: string; points: number }; streakLeader: { nickname: string; value: number } }
  | { kind: 'persona'; personaId: PersonaId; title: string; tagline: string; description: string }
  | { kind: 'share'; sessionId: string };

export function completionLine(rate: number): string {
  if (rate >= 0.7) return "Apparently, fear wasn't on your Christmas list.";
  if (rate >= 0.4) return 'Bold when it counted. Selective when it didn’t.';
  if (rate > 0) return 'You picked your battles. Carefully.';
  return 'You came, you saw, you kept your peace.';
}

function me(bundle: ResultsBundle): PlayerResult {
  return bundle.results.find((r) => r.playerId === bundle.meId) ?? bundle.results[0];
}

/** One insight per slide, from real numbers only. */
export function buildSlides(bundle: ResultsBundle): SlideSpec[] {
  const mine = me(bundle);
  const s = mine.stats;
  const slides: SlideSpec[] = [{ kind: 'intro', nickname: mine.nickname }];

  slides.push({ kind: 'completion', completed: s.completed, resolved: s.resolved, line: completionLine(s.completionRate) });

  if (s.completed > 0 && s.favouriteCategory) {
    const bars = CATEGORIES.map((category) => ({ category, count: s.completedByCategory[category] }))
      .filter((b) => b.count > 0)
      .sort((a, b) => b.count - a.count || CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category));
    slides.push({ kind: 'category', favourite: s.favouriteCategory, bars });
  }

  slides.push({ kind: 'behaviour', longestStreak: s.longestStreak, passes: s.skipped + s.timedOut });

  if (bundle.results.length > 1) {
    const top = bundle.results.reduce((a, b) => (b.stats.points > a.stats.points ? b : a));
    const streak = bundle.results.reduce((a, b) => (b.stats.longestStreak > a.stats.longestStreak ? b : a));
    slides.push({
      kind: 'crew',
      rank: s.rank,
      playerCount: bundle.results.length,
      topScorer: { nickname: top.nickname, points: top.stats.points },
      streakLeader: { nickname: streak.nickname, value: streak.stats.longestStreak },
    });
  }

  const persona = PERSONAS[mine.personaId];
  slides.push({ kind: 'persona', personaId: mine.personaId, title: persona.title, tagline: persona.tagline, description: describeResult(mine).description });
  slides.push({ kind: 'share', sessionId: bundle.sessionId });
  return slides;
}

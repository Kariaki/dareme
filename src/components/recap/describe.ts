import type { PlayerResult } from '@/engine/types';

/**
 * Stand-in for track 1's `describeResult` (src/engine/describe.ts, same signature).
 * At merge, replace this file's body with `export { describeResult } from '@/engine/describe'`.
 * Uses real numbers only.
 */
export function describeResult(result: PlayerResult): { description: string; headline: { value: string; label: string } } {
  const s = result.stats;
  const passes = s.skipped + s.timedOut;
  const parts = [`${s.completed} of ${s.resolved} dares done`];
  if (s.longestStreak > 1) parts.push(`a ${s.longestStreak}-dare streak`);
  if (passes > 0) parts.push(`${passes} strategic ${passes === 1 ? 'pass' : 'passes'}`);
  return {
    description: `${parts.join(', ')}. ${s.points} points on the board.`,
    headline: { value: String(s.points), label: 'points' },
  };
}

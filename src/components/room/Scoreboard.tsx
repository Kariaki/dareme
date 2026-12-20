import type { GameState } from '@/engine/types';

export function Scoreboard({ state }: { state: GameState }) {
  const rows = state.players
    .filter((p) => !p.left || (state.tally[p.id]?.score ?? 0) > 0)
    .map((p) => ({ p, score: state.tally[p.id]?.score ?? 0 }))
    .sort((a, b) => b.score - a.score || a.p.joinOrder - b.p.joinOrder);
  return (
    <ol aria-label="Scores" className="flex flex-col gap-1 text-sm">
      {rows.map(({ p, score }) => (
        <li key={p.id} data-testid="score-row" data-player={p.id} className="flex justify-between gap-3">
          <span className="truncate">{p.nickname}</span>
          <span className="font-display font-black" data-testid="score">{score}</span>
        </li>
      ))}
    </ol>
  );
}

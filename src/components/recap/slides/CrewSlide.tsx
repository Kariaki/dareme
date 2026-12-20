import { SlideShell, Kicker } from './SlideShell';

export function CrewSlide({ rank, playerCount, topScorer, streakLeader }: {
  rank: number | null;
  playerCount: number;
  topScorer: { nickname: string; points: number };
  streakLeader: { nickname: string; value: number };
}) {
  return (
    <SlideShell className="bg-ink text-cream">
      <Kicker>Your crew of {playerCount}</Kicker>
      {rank !== null && (
        <p className="mt-6 font-display text-[clamp(6rem,36vw,9rem)] font-black italic leading-[0.8] text-cherry">#{rank}</p>
      )}
      <p className="font-display text-2xl font-black uppercase">{rank === 1 ? 'Top of the table' : `of ${playerCount} players`}</p>
      <dl className="mt-auto flex flex-col gap-5">
        <div>
          <dt className="font-display text-sm font-black uppercase tracking-widest opacity-70">Top scorer</dt>
          <dd className="break-words font-display text-3xl font-black">{topScorer.nickname} · {topScorer.points} pts</dd>
        </div>
        <div>
          <dt className="font-display text-sm font-black uppercase tracking-widest opacity-70">Longest streak</dt>
          <dd className="break-words font-display text-3xl font-black">{streakLeader.nickname} · {streakLeader.value} in a row</dd>
        </div>
      </dl>
    </SlideShell>
  );
}

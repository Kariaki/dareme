import { SlideShell, Kicker } from './SlideShell';

export function BehaviourSlide({ longestStreak, passes }: { longestStreak: number; passes: number }) {
  return (
    <SlideShell className="bg-violet text-cream">
      <Kicker>How you played it</Kicker>
      <div className="mt-8 flex flex-col gap-10">
        <div>
          <p className="font-display text-[clamp(5rem,30vw,8rem)] font-black italic leading-[0.8]">{longestStreak}</p>
          <p className="font-display text-2xl font-black uppercase">{longestStreak === 1 ? 'dare in a row, best run' : 'dares in a row, best run'}</p>
        </div>
        <div>
          <p className="font-display text-[clamp(5rem,30vw,8rem)] font-black italic leading-[0.8] text-yellow">{passes}</p>
          <p className="font-display text-2xl font-black uppercase">{passes === 1 ? 'strategic pass' : 'strategic passes'}</p>
        </div>
      </div>
      <p className="mt-auto text-lg font-semibold">{passes === 0 ? 'No retreats. None.' : 'Skipping is free. Always.'}</p>
    </SlideShell>
  );
}

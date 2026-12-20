import { SlideShell, Kicker } from './SlideShell';

export function CompletionSlide({ completed, resolved, line }: { completed: number; resolved: number; line: string }) {
  return (
    <SlideShell className="bg-yellow text-ink">
      <Kicker>Dares you actually did</Kicker>
      <p className="mt-6 font-display text-[clamp(6rem,38vw,10rem)] font-black italic leading-[0.8] tracking-tighter">
        {completed}/{resolved}
      </p>
      <p className="font-display text-2xl font-black uppercase">dares</p>
      <p className="mt-auto font-display text-3xl font-black leading-tight">{line}</p>
    </SlideShell>
  );
}

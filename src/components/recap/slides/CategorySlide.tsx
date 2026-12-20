import type { Category } from '@/engine/types';
import { CATEGORY_LABEL } from '@/components/game/labels';
import { Shape } from '@/components/ui/Shape';
import { SlideShell, Kicker } from './SlideShell';

export function CategorySlide({ favourite, bars }: { favourite: Category; bars: { category: Category; count: number }[] }) {
  const max = Math.max(...bars.map((b) => b.count));
  return (
    <SlideShell className="bg-pine text-cream">
      <Kicker>Your favourite flavour</Kicker>
      <h2 className="mt-3 break-words font-display text-[clamp(2.25rem,11.5vw,3.75rem)] font-black uppercase italic leading-[0.88] tracking-tight text-yellow">
        {CATEGORY_LABEL[favourite]}
      </h2>
      <Shape kind="star" color="#FFC700" className="mx-auto my-8 size-28 rotate-12 opacity-90" />
      <ul className="mt-auto flex flex-col gap-3" aria-label="Dares completed by category">
        {bars.map((b) => (
          <li key={b.category} className="flex items-center gap-3">
            <span className="w-28 shrink-0 font-display text-sm font-black uppercase">{CATEGORY_LABEL[b.category]}</span>
            <span className="h-7 bg-cream" style={{ width: `${Math.max(8, (b.count / max) * 100)}%` }} aria-hidden />
            <span className="font-display text-xl font-black tabular-nums">{b.count}</span>
          </li>
        ))}
      </ul>
    </SlideShell>
  );
}

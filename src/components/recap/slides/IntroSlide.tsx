import { Shape } from '@/components/ui/Shape';
import { Wordmark } from '@/components/ui/Wordmark';
import { SlideShell, Kicker } from './SlideShell';

export function IntroSlide({ nickname }: { nickname: string }) {
  return (
    <SlideShell className="bg-cherry text-cream">
      <Shape kind="jagged" color="#FFC700" className="absolute -right-16 top-24 size-64 rotate-12" />
      <div className="relative self-start -rotate-2 bg-ink px-3 py-2"><Wordmark size="sm" /></div>
      <div className="relative mt-auto flex flex-col gap-4">
        <Kicker>{nickname}&apos;s recap</Kicker>
        <h2 className="font-display text-6xl font-black uppercase italic leading-[0.88] tracking-tight">
          Your December. <span className="text-ink">Unfiltered.</span>
        </h2>
      </div>
    </SlideShell>
  );
}

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Screen } from '@/components/ui/Screen';
import { ModeSelect } from '@/components/game/ModeSelect';

export default function PlayPage() {
  return (
    <Screen tone="ink" className="gap-6 pb-8">
      <Link href="/" aria-label="Back" className="-ml-2 mt-2 grid size-11 place-items-center">
        <ArrowLeft className="size-6" aria-hidden />
      </Link>
      <h1 className="font-display text-5xl font-black uppercase italic leading-[0.9] tracking-tight">
        How are you <span className="text-cherry">playing?</span>
      </h1>
      <ModeSelect />
    </Screen>
  );
}

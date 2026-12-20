import Link from 'next/link';
import { buttonClasses } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';

/** Shown when NEXT_PUBLIC_ROOMS_ENABLED=false (solo-only launch). */
export function RoomsOff() {
  return (
    <Screen tone="violet" className="justify-center gap-6">
      <h1 className="font-display text-5xl font-black leading-[0.9]">Rooms are taking a short break.</h1>
      <p className="text-lg">Solo dares are open. Play now and challenge your friends with your card.</p>
      <Link href="/play" className={buttonClasses('primary', 'lg')}>Play solo</Link>
    </Screen>
  );
}

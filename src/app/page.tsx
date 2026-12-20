import Link from 'next/link';
import { BookOpen, DoorOpen, PartyPopper, User } from 'lucide-react';
import { Screen } from '@/components/ui/Screen';
import { Wordmark } from '@/components/ui/Wordmark';
import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Shape } from '@/components/ui/Shape';
import { buttonClasses } from '@/components/ui/Button';
import { TrackOnMount } from '@/components/game/TrackOnMount';
import { ResumeBanner } from '@/components/game/ResumeBanner';
import { ROOMS_ENABLED } from '@/lib/flags';

export default function Home() {
  return (
    <Screen tone="pine" className="gap-6 pb-8">
      <TrackOnMount event="landing_viewed" />
      <header className="relative flex items-start justify-between pt-4">
        <Wordmark size="lg" />
        <Shape kind="jagged" color="#FFC700" className="absolute -right-6 -top-2 size-36 rotate-12" />
        <span className="relative mr-2 mt-10 rotate-12 font-display text-sm font-black uppercase leading-tight text-ink">
          The holiday
          <br />
          dare machine
        </span>
      </header>

      <div className="relative">
        <PhotoSlot slot="hero" className="h-48 w-full -rotate-1 border-4 border-ink" />
        <span className="absolute -bottom-4 left-3 rotate-[-3deg] bg-cherry px-3 py-1 font-display text-sm font-black uppercase text-cream shadow-[3px_3px_0_#0B0B0B]">
          No downloads. No sign-up. Just vibes.
        </span>
      </div>

      <section className="mt-2 flex flex-col gap-3">
        <h1 className="font-display text-5xl font-black uppercase italic leading-[0.9] tracking-tight">
          Detty December <span className="text-yellow">starts here.</span>
        </h1>
        <Shape kind="underline" color="#FF3B3B" className="-mt-2 h-5 w-48" />
        <p className="text-lg leading-snug">
          Play hilarious dares, discover your holiday personality and challenge your crew.
        </p>
      </section>

      <ResumeBanner />

      <nav className="mt-auto flex flex-col gap-3" aria-label="Start playing">
        {ROOMS_ENABLED ? (
          <>
            <Link href="/play?intent=room" className={buttonClasses('primary', 'lg')}>
              <PartyPopper className="size-6 shrink-0" aria-hidden />
              <span className="flex-1 text-left">Create a room</span>
            </Link>
            <Link href="/room/join" className={buttonClasses('secondary', 'md')}>
              <DoorOpen className="size-6 shrink-0" aria-hidden />
              <span className="flex-1 text-left">Join a room</span>
            </Link>
          </>
        ) : (
          <p className="rounded-sm bg-ink/40 px-4 py-3 text-center font-display font-black uppercase">Rooms opening soon</p>
        )}
        <Link href="/play/solo" className={buttonClasses(ROOMS_ENABLED ? 'danger' : 'primary', ROOMS_ENABLED ? 'md' : 'lg')}>
          <User className="size-6 shrink-0" aria-hidden />
          <span className="flex-1 text-left">Play solo</span>
        </Link>
        <Link href="/how-to-play" className={buttonClasses('ghost', 'md')}>
          <BookOpen className="size-6 shrink-0" aria-hidden />
          <span className="flex-1 text-left">How to play</span>
        </Link>
      </nav>
      <footer className="text-center text-xs opacity-70">
        <Link href="/privacy" className="inline-block min-h-11 px-3 py-3 underline">Privacy</Link>
      </footer>
    </Screen>
  );
}

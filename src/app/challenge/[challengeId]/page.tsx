import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { buttonClasses } from '@/components/ui/Button';
import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Screen } from '@/components/ui/Screen';
import { Shape } from '@/components/ui/Shape';
import { Wordmark } from '@/components/ui/Wordmark';
import { PERSONAS } from '@/engine/personas';
import { getChallenge, type PublicChallenge } from '@/lib/share/challenges';
import { ChallengeActions } from './ChallengeActions';

export async function generateMetadata({ params }: PageProps<'/challenge/[challengeId]'>): Promise<Metadata> {
  const { challengeId } = await params;
  await connection(); // expiry is checked against the request time
  const c = await getChallenge(challengeId);
  if (!c) return { title: 'DARE ME! — Discover your December personality', robots: { index: false } };
  const title = `${c.nickname} is ${PERSONAS[c.personaId].title}. Beat this score.`;
  const description = `${c.completed}/${c.total} dares completed. Think you can beat it? Discover your own December personality.`;
  return { title, description, robots: { index: false }, openGraph: { title, description, type: 'website' }, twitter: { card: 'summary_large_image', title, description } };
}

export default function ChallengePage({ params }: PageProps<'/challenge/[challengeId]'>) {
  return (
    <Suspense fallback={<Screen><div className="m-auto"><Wordmark /></div></Screen>}>
      <Challenge params={params} />
    </Suspense>
  );
}

async function Challenge({ params }: Pick<PageProps<'/challenge/[challengeId]'>, 'params'>) {
  const { challengeId } = await params;
  await connection(); // expiry is checked against the request time
  const c = await getChallenge(challengeId);
  return c ? <Live c={c} /> : <Recovery />;
}

function Live({ c }: { c: PublicChallenge }) {
  const p = PERSONAS[c.personaId];
  const href = `/play/solo?rounds=${c.config.rounds}&difficulty=${c.config.difficulty}&from=${c.id}&nick=${encodeURIComponent(c.nickname)}`;
  return (
    <Screen className="gap-6">
      <Wordmark size="sm" className="mt-2" />
      <section
        aria-label={`${c.nickname}'s card`}
        className="relative overflow-hidden rounded-3xl p-6 shadow-[0_8px_0_#000]"
        style={{ background: p.colors.bg, color: p.colors.fg }}
      >
        <Shape kind="jagged" color={p.colors.accent} className="pointer-events-none absolute -right-16 -top-16 size-56 opacity-80" />
        <div className="relative flex items-start justify-between gap-4">
          <p className="text-sm font-bold uppercase tracking-[0.2em]">Challenge from</p>
          <PhotoSlot slot={c.personaId} className="size-20 shrink-0 rounded-2xl" />
        </div>
        <p className="relative -mt-6 max-w-[70%] break-words font-display text-4xl font-black leading-none">{c.nickname}</p>
        <h1 className="relative mt-6 font-display text-5xl font-black leading-[0.9] tracking-tight [text-wrap:balance]">{p.title}</h1>
        <p className="relative mt-3 text-lg font-semibold leading-snug">{p.tagline}</p>
        <div className="relative mt-6 flex items-end justify-between gap-4 border-t-4 pt-4" style={{ borderColor: p.colors.fg }}>
          <p className="font-display text-6xl font-black leading-none">
            {c.completed}/{c.total}
            <span className="ml-2 align-middle text-lg font-bold">dares</span>
          </p>
          <p className="whitespace-nowrap font-display text-2xl font-black">{c.points.toLocaleString('en-US')} pts</p>
        </div>
      </section>
      <p className="text-center text-lg font-semibold">Think you can beat it?</p>
      <ChallengeActions id={c.id} href={href} personaId={c.personaId} />
      <Link href="/" className="text-center text-base font-bold underline underline-offset-4">Discover your own December personality</Link>
      <p className="mt-auto text-center text-xs text-cream/60">Same rounds and difficulty as {c.nickname}. Skipping is always allowed.</p>
    </Screen>
  );
}

function Recovery() {
  return (
    <Screen className="items-center justify-center gap-8 text-center">
      <Wordmark />
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-4xl font-black leading-none">This challenge has wrapped up.</h1>
        <p className="text-lg text-cream/80">Challenge links last 30 days, or this one doesn&apos;t exist.</p>
      </div>
      <Link href="/play" className={buttonClasses('primary', 'lg')}>
        <span className="flex-1 text-center">Discover your own December personality</span>
      </Link>
    </Screen>
  );
}

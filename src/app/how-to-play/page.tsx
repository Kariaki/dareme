import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { Screen } from '@/components/ui/Screen';
import { buttonClasses } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'How to play — DARE ME!' };

const STEPS = [
  { n: '1', title: 'Pick how you play', body: 'Solo on your phone, or a room where everyone joins on their own phone.', tone: 'bg-yellow text-ink' },
  { n: '2', title: 'Reveal a dare', body: 'Chill 50, Spicy 75, Chaos 100 points. Every dare is safe, funny and free.', tone: 'bg-cherry text-cream' },
  { n: '3', title: 'Do it or skip it', body: 'Tap Done when you have done it. Skipping costs nothing. Nobody checks; your crew is the judge.', tone: 'bg-violet text-cream' },
  { n: '4', title: 'Meet your persona', body: 'Your choices reveal your December personality. Share the card to your Status if you like.', tone: 'bg-cream text-ink' },
];

export default function HowToPlayPage() {
  return (
    <Screen tone="pine" className="gap-6 pb-8">
      <Link href="/" aria-label="Back" className="-ml-2 mt-2 grid size-11 place-items-center">
        <ArrowLeft className="size-6" aria-hidden />
      </Link>
      <h1 className="font-display text-5xl font-black uppercase italic leading-[0.9] tracking-tight">
        How to <span className="text-yellow">play</span>
      </h1>
      <ol className="flex flex-col gap-4">
        {STEPS.map((s, i) => (
          <li key={s.n} className={`flex gap-4 rounded-sm border-4 border-ink p-4 shadow-[5px_5px_0_#0B0B0B] ${s.tone} ${i % 2 ? 'rotate-1' : '-rotate-1'}`}>
            <span aria-hidden className="font-display text-5xl font-black italic leading-none">{s.n}</span>
            <div>
              <h2 className="font-display text-2xl font-black uppercase leading-none">{s.title}</h2>
              <p className="mt-1 leading-snug">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-sm opacity-90">You need at least 5 dares for a full persona. Nothing is ever posted for you.</p>
      <Link href="/play/solo" className={`${buttonClasses('primary', 'lg')} mt-auto`}>
        <span className="flex-1 text-center">Play solo now</span>
      </Link>
    </Screen>
  );
}

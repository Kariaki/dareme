import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft } from 'lucide-react';
import { Screen } from '@/components/ui/Screen';

export const metadata: Metadata = { title: 'Privacy — DARE ME!' };

const ITEMS: { title: string; body: string }[] = [
  { title: 'Solo games stay on your phone', body: 'Your nickname, avatar, dares and results are saved in this browser only. Clear your browser data and they are gone.' },
  { title: 'Rooms are deleted after 24 hours', body: 'When you play in a room, your nickname, avatar and game moves are stored so everyone stays in sync. Rooms expire 24 hours after they are created.' },
  { title: 'Challenge links only if you say so', body: 'A challenge link is created only when you tap to make one and agree. It shows your nickname, persona and score, and expires after 30 days.' },
  { title: 'We never read your contacts or messages', body: 'Sharing opens your phone’s own share sheet or WhatsApp. Nothing is sent or posted for you.' },
  { title: 'No selfies', body: 'This version never asks for or collects photos of you.' },
  { title: 'Light, anonymous analytics', body: 'We count events like “game finished” with a random id. No names, no IP addresses stored.' },
];

export default function PrivacyPage() {
  return (
    <Screen tone="cream" className="gap-6 pb-8">
      <Link href="/" aria-label="Back" className="-ml-2 mt-2 grid size-11 place-items-center">
        <ArrowLeft className="size-6" aria-hidden />
      </Link>
      <h1 className="font-display text-5xl font-black uppercase italic leading-[0.9] tracking-tight">
        Privacy, <span className="text-cherry">plainly.</span>
      </h1>
      <ul className="flex flex-col gap-5">
        {ITEMS.map((i) => (
          <li key={i.title} className="border-l-8 border-ink pl-4">
            <h2 className="font-display text-xl font-black leading-tight">{i.title}</h2>
            <p className="mt-1 leading-snug">{i.body}</p>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

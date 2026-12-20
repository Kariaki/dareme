import { notFound } from 'next/navigation';
import { ArrowRight, Play, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { Shape } from '@/components/ui/Shape';
import { Wordmark } from '@/components/ui/Wordmark';
import { PERSONAS } from '@/engine/personas';
import { DesignForm } from './DesignForm';

const SWATCHES = [
  ['ink', '#0B0B0B'], ['cream', '#F9F5E6'], ['cherry', '#FF3B3B'], ['pine', '#0E6B4D'],
  ['yellow', '#FFC700'], ['violet', '#7A5AFB'], ['whatsapp', '#25D366'], ['pink', '#FF6FB5'],
] as const;

/** Development-only design system preview. */
export default function DesignPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 p-6">
      <Wordmark />
      <section className="grid grid-cols-4 gap-3">
        {SWATCHES.map(([name, hex]) => (
          <div key={name} className="rounded-xl p-3 text-sm font-bold ring-1 ring-cream/30" style={{ background: hex, color: name === 'ink' || name === 'pine' || name === 'violet' ? '#F9F5E6' : '#0B0B0B' }}>
            {name}<br />{hex}
          </div>
        ))}
      </section>
      <section className="flex flex-col gap-2">
        <p className="font-display text-6xl font-black leading-[0.85] tracking-tight">Detty December starts here.</p>
        <p className="font-display text-2xl font-bold">Satoshi display / 700–900</p>
        <p className="font-sans">Inter for interface text and long dare instructions.</p>
      </section>
      <section className="flex max-w-sm flex-col gap-4">
        <Button icon={Users} trailing={<ArrowRight aria-hidden />}>Create a room</Button>
        <Button variant="secondary">Join a room</Button>
        <Button variant="danger" icon={Play}>Play solo</Button>
        <Button variant="whatsapp">Invite on WhatsApp</Button>
        <Button variant="ghost">Skip</Button>
        <Button disabled>Disabled</Button>
      </section>
      <section className="flex flex-wrap items-center gap-4 text-yellow">
        <Shape kind="jagged" className="size-20 text-cherry" />
        <Shape kind="star" className="size-12" />
        <Shape kind="bolt" className="h-16" />
        <Shape kind="crown" className="w-24" />
        <Shape kind="underline" className="w-40" />
        <Shape kind="arrow" className="w-28" />
      </section>
      <section className="grid grid-cols-3 gap-3">
        {Object.values(PERSONAS).map((p) => (
          <div key={p.id} className="flex flex-col gap-2">
            <PhotoSlot slot={p.id} className="aspect-[3/4] w-full" />
            <span className="text-xs">{p.title}</span>
          </div>
        ))}
      </section>
      <DesignForm />
    </div>
  );
}

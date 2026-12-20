'use client';
import Link from 'next/link';
import { useState } from 'react';
import { X } from 'lucide-react';
import { ModeCard } from './ModeCard';
import { buttonClasses } from '@/components/ui/Button';
import { ROOMS_ENABLED } from '@/lib/flags';
import { track } from '@/lib/analytics';

const SOON = 'Rooms opening soon';

export function ModeSelect() {
  const [familySheet, setFamilySheet] = useState(false);
  const pick = (mode: string) => () => track('mode_selected', { mode });

  return (
    <div className="flex flex-col gap-5">
      <ModeCard onClick={pick('friends')} title="Friends" emoji="🎉" tone="yellow" tilt="left"
          description="2–10 people, everyone on their own phone. Who chickens out first?"
          href={ROOMS_ENABLED ? '/room/create?mode=friends' : undefined} disabledNote={ROOMS_ENABLED ? undefined : SOON} />
      <ModeCard onClick={pick('couples')} title="Couples" emoji="💞" tone="pink" tilt="right"
          description="Just the two of you. Find out who's really the bold one."
          href={ROOMS_ENABLED ? '/room/create?mode=couples' : undefined} disabledNote={ROOMS_ENABLED ? undefined : SOON} />
      <ModeCard title="Family" emoji="🏠" tone="pine" tilt="left"
        description="Family-safe dares only. Aunty-approved chaos."
        onClick={() => { track('mode_selected', { mode: 'family' }); setFamilySheet(true); }} />
      <ModeCard onClick={pick('solo')} title="Solo" emoji="🕺" tone="cherry" tilt="right"
          description="Just you and your nerve. Take on the dare machine alone." href="/play/solo" />

      {familySheet && (
        <div role="dialog" aria-modal="true" aria-labelledby="family-sheet-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/70" onClick={() => setFamilySheet(false)}>
          <div className="w-full max-w-[430px] border-t-4 border-ink bg-cream px-5 pb-8 pt-5 text-ink" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 id="family-sheet-title" className="font-display text-2xl font-black uppercase italic">How is the family playing?</h2>
              <button type="button" aria-label="Close" onClick={() => setFamilySheet(false)} className="grid size-11 place-items-center">
                <X className="size-6" aria-hidden />
              </button>
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {ROOMS_ENABLED ? (
                <Link href="/room/create?mode=family" className={buttonClasses('primary', 'lg')}>
                  <span className="flex-1 text-left">Same room, own phones</span>
                </Link>
              ) : (
                <p className="rounded-sm bg-ink/10 px-4 py-3 text-center font-display font-black uppercase">{SOON}</p>
              )}
              <Link href="/play/solo?mode=family" className={buttonClasses('secondary', 'lg', 'ring-4 ring-ink')}>
                <span className="flex-1 text-left">Just me</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Flame } from 'lucide-react';
import { buttonClasses } from '@/components/ui/Button';
import { track } from '@/lib/analytics';

/** Logs the open once and links to a solo game with the same settings. */
export function ChallengeActions({ id, href, personaId }: { id: string; href: string; personaId: string }) {
  useEffect(() => {
    track('challenge_opened', { challenge: id, persona: personaId });
  }, [id, personaId]);
  return (
    <Link href={href} className={buttonClasses('primary', 'lg')} onClick={() => track('challenge_started', { challenge: id })}>
      <Flame className="size-6 shrink-0" aria-hidden />
      <span className="flex-1 text-center">Beat this score</span>
    </Link>
  );
}

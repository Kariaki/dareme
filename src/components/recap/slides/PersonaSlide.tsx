'use client';
import { motion, useReducedMotion } from 'motion/react';
import { PhotoSlot } from '@/components/ui/PhotoSlot';
import { PERSONAS } from '@/engine/personas';
import type { PersonaId } from '@/engine/types';
import { Kicker } from './SlideShell';

export function PersonaSlide({ personaId, title, tagline, description }: { personaId: PersonaId; title: string; tagline: string; description: string }) {
  const reduce = useReducedMotion();
  const { colors } = PERSONAS[personaId];
  const slot = personaId === 'warming_up' ? 'hero' : personaId;
  return (
    <div className="relative flex h-full flex-col gap-3 overflow-y-auto overflow-x-hidden px-6 pb-8 pt-16" style={{ background: colors.bg, color: colors.fg }}>
      <Kicker>Your holiday persona is…</Kicker>
      <motion.div
        initial={reduce ? false : { scale: 0.7, rotate: -6, opacity: 0 }}
        animate={{ scale: 1, rotate: -2, opacity: 1 }}
        transition={{ delay: reduce ? 0 : 0.9, type: 'spring', stiffness: 260, damping: 18 }}
      >
        <PhotoSlot slot={slot} className="h-[clamp(6rem,26dvh,13rem)] w-full border-4 border-ink" />
      </motion.div>
      <motion.div
        className="flex flex-col gap-3"
        initial={reduce ? false : { opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduce ? 0 : 1.3, duration: 0.4 }}
      >
        <h2 className="break-words font-display text-[clamp(2rem,10.5vw,3.75rem)] font-black uppercase italic leading-[0.88] tracking-tight">
          {title}
        </h2>
        <p className="font-display text-xl font-black leading-tight" style={{ color: colors.accent }}>{tagline}</p>
        <p className="text-base font-medium leading-snug">{description}</p>
      </motion.div>
    </div>
  );
}

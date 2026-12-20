'use client';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Shape } from '@/components/ui/Shape';

/** 2.5 s title card before the first dare. Tap anywhere to skip. */
export function GameIntro({ solo, onDone }: { solo: boolean; onDone: () => void }) {
  const reduce = useReducedMotion();
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const t = setTimeout(() => done.current(), 2500);
    return () => clearTimeout(t);
  }, []);

  return (
    <button type="button" onClick={onDone} aria-label="Skip intro"
      className="fixed inset-0 z-40 flex flex-col items-start justify-center gap-6 overflow-hidden bg-cherry px-6 text-left text-cream">
      <Shape kind="jagged" color="#FFC700" className="absolute -right-16 -top-16 size-72" />
      <Shape kind="bolt" color="#0B0B0B" className="absolute bottom-16 right-8 h-40 w-24" />
      <motion.p
        className="relative max-w-sm font-display text-3xl font-black leading-tight"
        initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
      >
        {solo ? 'Your reputation is on the line.' : "Your crew is ready. Your reputation isn't."}
      </motion.p>
      <motion.h1
        className="relative font-display text-6xl font-black uppercase italic leading-none tracking-tight text-ink"
        initial={reduce ? false : { scale: 1.5, rotate: -6, opacity: 0 }} animate={{ scale: 1, rotate: -2, opacity: 1 }}
        transition={{ delay: reduce ? 0 : 0.5, type: 'spring', stiffness: 300, damping: 18 }}
      >
        Let the dares <span className="mt-1 inline-block bg-cream px-1">begin.</span>
      </motion.h1>
      <span className="relative mt-6 text-sm font-semibold opacity-80">Tap to skip</span>
    </button>
  );
}

'use client';
import { motion, useReducedMotion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Shape } from '@/components/ui/Shape';

/**
 * "The dares are over." Moves on to the recap after 2 s or a tap.
 * Pass `onDone` to take over what happens next (solo shows the recap in place when offline).
 */
export function GameOver({ href, onDone }: { href: string; onDone?: () => void }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const fired = useRef(false);
  const next = useRef(() => {});
  useEffect(() => {
    next.current = () => {
      if (fired.current) return;
      fired.current = true;
      if (onDone) onDone();
      else router.push(href);
    };
  }, [href, onDone, router]);
  useEffect(() => {
    const t = setTimeout(() => next.current(), 2000);
    return () => clearTimeout(t);
  }, []);

  return (
    <button type="button" onClick={() => next.current()} aria-label="See your results"
      className="fixed inset-0 z-40 flex flex-col items-start justify-center gap-6 overflow-hidden bg-ink px-6 text-left text-cream">
      <Shape kind="star" color="#FFC700" className="absolute right-6 top-16 size-24" />
      <motion.h1
        className="relative font-display text-5xl font-black uppercase italic leading-[0.9] tracking-tight"
        initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
      >
        The dares are over. <span className="text-yellow">The evidence is in.</span>
      </motion.h1>
      <motion.p className="relative text-xl font-semibold" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.6 }}>
        Let&apos;s talk about your December personality.
      </motion.p>
      <span className="relative mt-6 text-sm opacity-70">Tap to continue</span>
    </button>
  );
}

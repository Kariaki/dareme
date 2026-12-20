'use client';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import type { ReactNode } from 'react';

// Three entrances, picked by turn index so consecutive dares feel different. Transform/opacity only.
const VARIANTS: Variants[] = [
  { hidden: { clipPath: 'inset(0 100% 0 0)', opacity: 1 }, shown: { clipPath: 'inset(0 0% 0 0)', opacity: 1, transition: { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] } } }, // wipe
  { hidden: { scale: 0.6, opacity: 0 }, shown: { scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 320, damping: 22 } } }, // scale-in
  { hidden: { rotate: -14, scale: 1.4, opacity: 0 }, shown: { rotate: 0, scale: 1, opacity: 1, transition: { type: 'spring', stiffness: 400, damping: 18 } } }, // rotate-stamp
];

export function RevealMotion({ index, children, className = '' }: { index: number; children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} variants={VARIANTS[index % VARIANTS.length]} initial="hidden" animate="shown">
      {children}
    </motion.div>
  );
}

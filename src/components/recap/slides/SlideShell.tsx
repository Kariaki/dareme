import type { ReactNode } from 'react';

/** Full-bleed poster for one recap slide. */
export function SlideShell({ className, children }: { className: string; children: ReactNode }) {
  return <div className={`relative flex h-full flex-col overflow-hidden px-6 pb-10 pt-20 ${className}`}>{children}</div>;
}

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="font-display text-sm font-black uppercase tracking-widest">{children}</p>;
}

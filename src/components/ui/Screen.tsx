import type { ReactNode } from 'react';

export type Tone = 'ink' | 'cream' | 'pine' | 'cherry' | 'violet' | 'yellow';

const TONES: Record<Tone, string> = {
  ink: 'bg-ink text-cream',
  cream: 'bg-cream text-ink',
  pine: 'bg-pine text-cream',
  cherry: 'bg-cherry text-cream',
  violet: 'bg-violet text-cream',
  yellow: 'bg-yellow text-ink',
};

/** Full-height poster screen. Phone-width column; on wide screens the tone fills the sides. */
export function Screen({ tone = 'ink', className = '', children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <div className={`grain min-h-dvh w-full ${TONES[tone]}`}>
      <main className={`relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col overflow-x-hidden px-5 pt-safe pb-safe ${className}`}>
        {children}
      </main>
    </div>
  );
}

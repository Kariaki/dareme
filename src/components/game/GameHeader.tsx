import Link from 'next/link';
import { X } from 'lucide-react';

/** Thin top bar: round counter, score, and a way out (the game stays saved). */
export function GameHeader({ round, rounds, score, exitHref = '/' }: { round: number; rounds: number; score: number; exitHref?: string }) {
  return (
    <header className="flex items-center justify-between gap-3 pt-2">
      <Link href={exitHref} aria-label="Leave game (it stays saved)" className="-ml-2 grid size-11 place-items-center">
        <X className="size-6" aria-hidden />
      </Link>
      <p className="font-display text-sm font-black uppercase tracking-widest">
        Round {round}/{rounds}
      </p>
      <p className="font-display text-sm font-black uppercase tracking-widest" aria-label={`Score ${score}`}>
        {score} pts
      </p>
    </header>
  );
}

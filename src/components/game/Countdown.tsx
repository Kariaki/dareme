'use client';
import { useEffect, useRef, useState } from 'react';

const key = (id: string) => `dareme:timer:${id}`;

function startedAt(timerId: string): number {
  try {
    const saved = Number(sessionStorage.getItem(key(timerId)));
    if (saved > 0) return saved;
    const now = Date.now();
    sessionStorage.setItem(key(timerId), String(now));
    return now;
  } catch {
    return Date.now();
  }
}

/**
 * Optional dare timer. Survives a refresh (start time kept per turn in sessionStorage)
 * and calls `onDone` once when it reaches zero.
 */
export function Countdown({ timerId, seconds, onDone }: { timerId: string; seconds: number; onDone: () => void }) {
  const [left, setLeft] = useState(seconds);
  const fired = useRef(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const start = startedAt(timerId);
    const tick = () => {
      const remaining = Math.max(0, Math.ceil(seconds - (Date.now() - start) / 1000));
      setLeft(remaining);
      if (remaining === 0 && !fired.current) {
        fired.current = true;
        done.current();
      }
    };
    // First tick after 250 ms keeps setState out of the effect body.
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [timerId, seconds]);

  const pct = (left / seconds) * 100;
  return (
    <div className="flex items-center gap-3" role="timer" aria-live="off" aria-label={`${left} seconds left`}>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-ink/20">
        <div className="h-full origin-left bg-ink transition-transform duration-300" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <span className="w-14 text-right font-display text-3xl font-black tabular-nums">{left}s</span>
    </div>
  );
}

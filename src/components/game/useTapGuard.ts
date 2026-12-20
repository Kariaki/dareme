'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

/** How long a tap keeps the screen locked when nothing tells us the action failed. */
export const TAP_LOCK_MS = 4000;

/**
 * One tap per screen state. After the first tap every button is locked until `key` changes
 * (the turn moved on), so a double tap can never send two actions. The lock also lifts when a
 * request finishes without changing the state (`pending` true → false, e.g. a failed server call),
 * or after TAP_LOCK_MS, so a failed action can never freeze the screen.
 */
export function useTapGuard(key: string, pending = false) {
  // Unlocking bumps the epoch, which makes a new token; the ref check alone blocks repeat taps,
  // even two taps that land before React re-renders.
  const [epoch, setEpoch] = useState(0);
  const [lockedToken, setLockedToken] = useState<string | null>(null);
  const [wasPending, setWasPending] = useState(pending);
  const tapped = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const token = `${key}#${epoch}`;

  if (wasPending !== pending) {
    setWasPending(pending);
    if (wasPending && !pending && lockedToken !== null) setEpoch((e) => e + 1); // request ended, state unchanged
  }

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const guard = useCallback(
    (fn: () => void) => () => {
      if (tapped.current === token) return;
      tapped.current = token;
      setLockedToken(token);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setEpoch((e) => e + 1), TAP_LOCK_MS);
      fn();
    },
    [token],
  );
  return { locked: lockedToken === token, guard };
}

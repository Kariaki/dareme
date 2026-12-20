'use client';
import { useCallback, useRef, useState } from 'react';

/**
 * One tap per screen state. After the first tap every button is locked until `key`
 * changes (the turn moved on), so a double tap can never send two actions.
 */
export function useTapGuard(key: string) {
  const tapped = useRef<string | null>(null);
  const [lockedKey, setLockedKey] = useState<string | null>(null);
  const locked = lockedKey === key;
  const guard = useCallback(
    (fn: () => void) => () => {
      if (tapped.current === key) return;
      tapped.current = key;
      setLockedKey(key);
      fn();
    },
    [key],
  );
  return { locked, guard };
}

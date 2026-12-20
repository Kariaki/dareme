import { it, expect } from 'vitest';
import { REVEAL_VARIANTS } from './RevealMotion';

it('reveal animations use transform and opacity only', () => {
  const allowed = new Set(['x', 'y', 'scale', 'scaleX', 'scaleY', 'rotate', 'opacity', 'transition', 'originX', 'originY']);
  for (const v of REVEAL_VARIANTS) {
    for (const frame of Object.values(v)) {
      for (const key of Object.keys(frame as object)) expect(allowed.has(key), key).toBe(true);
    }
  }
  expect(REVEAL_VARIANTS).toHaveLength(3);
});

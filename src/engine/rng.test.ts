import { it, expect } from 'vitest';
import { nextRng } from './rng';

it('is deterministic for a seed', () => {
  expect(nextRng(42)).toEqual(nextRng(42));
  expect(nextRng(42).value).not.toBe(nextRng(43).value);
});

it('produces values in [0,1)', () => {
  let rng = 12345;
  for (let i = 0; i < 1000; i++) {
    const r = nextRng(rng);
    expect(r.value).toBeGreaterThanOrEqual(0);
    expect(r.value).toBeLessThan(1);
    rng = r.rng;
  }
});

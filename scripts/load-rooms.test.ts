import { it, expect } from 'vitest';
import { percentile, summarise } from './load-rooms';

it('percentile uses nearest rank', () => {
  const xs = [5, 1, 4, 2, 3];
  expect(percentile(xs, 50)).toBe(3);
  expect(percentile(xs, 95)).toBe(5);
  expect(percentile([], 50)).toBe(0);
});

it('summarise counts and percentiles per kind', () => {
  const s = summarise([
    { kind: 'action', ms: 10, ok: true },
    { kind: 'action', ms: 30, ok: true },
    { kind: 'action', ms: 20, ok: false },
    { kind: 'join', ms: 7, ok: true },
  ]);
  expect(s.action).toEqual({ count: 3, errors: 1, p50: 20, p95: 30, max: 30 });
  expect(s.join.count).toBe(1);
});

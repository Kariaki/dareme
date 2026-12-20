import { it, expect } from 'vitest';
import { DareSchema, GameConfigSchema } from './schemas';
import { DARES } from '@/content/dares';

it('every sample dare is valid and ids are unique', () => {
  DARES.forEach((d) => expect(DareSchema.parse(d)).toEqual(d));
  expect(new Set(DARES.map((d) => d.id)).size).toBe(DARES.length);
});

it('rejects a dare with unknown category', () => {
  expect(DareSchema.safeParse({ ...DARES[0], category: 'drinking' }).success).toBe(false);
});

it('rejects rounds other than 5/10/20', () => {
  expect(GameConfigSchema.safeParse({ mode: 'solo', difficulty: 'chill', rounds: 7, timer: false }).success).toBe(false);
  expect(GameConfigSchema.safeParse({ mode: 'solo', difficulty: 'chill', rounds: 10, timer: false }).success).toBe(true);
});

import { it, expect } from 'vitest';
import { fitNicknameSize } from './fitText';

it('keeps the base size for a short name', () => {
  expect(fitNicknameSize('Ada', 900, 140)).toBe(140);
});

it('shrinks for 20 wide characters, never below 0.55 x base', () => {
  const size = fitNicknameSize('W'.repeat(20), 900, 140);
  expect(size).toBeLessThan(140);
  expect(size).toBeGreaterThanOrEqual(140 * 0.55);
});

it('shrinks wide letters more than narrow ones', () => {
  expect(fitNicknameSize('WWWWWWWWWW', 900, 200)).toBeLessThan(fitNicknameSize('iiiiiiiiii', 900, 200));
});

it('counts emoji and other astral characters once', () => {
  expect(fitNicknameSize('🎄🎄🎄', 900, 140)).toBe(140);
});

it('sizes titles so the longest word fits', async () => {
  const { fitWordsSize } = await import('./fitText');
  expect(fitWordsSize('THE CHRISTMAS MENACE', 900, 172)).toBeLessThan(172);
  expect(fitWordsSize('FEARLESS LEGEND', 2000, 120)).toBe(120);
});

// Width of one character in em for Satoshi Black, estimated by class. Good enough to pick a size;
// the cards still allow wrapping as a last resort, so an underestimate never overflows.
function charEm(ch: string): number {
  if (/[\u200D\uFE0E\uFE0F]|\p{M}/u.test(ch)) return 0;
  if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(ch)) return 1.15;
  if (/[WM@]/.test(ch)) return 0.98;
  if (/[mw]/.test(ch)) return 0.86;
  if (/[iIl1.,:;'!|]/.test(ch)) return 0.3;
  if (/\s/.test(ch)) return 0.28;
  if (/[A-Z]/.test(ch)) return 0.74;
  if (/[a-z0-9]/.test(ch)) return 0.6;
  return 0.85;
}

/** Estimated rendered width of `text` in em. */
export function textEm(text: string): number {
  return Array.from(text).reduce((sum, ch) => sum + charEm(ch), 0);
}

/**
 * Font size (px) that fits `nickname` on one line of `maxWidthPx`, starting from `basePx`.
 * Never below 0.55 × base: past that point the card wraps the name instead of shrinking it further.
 */
export function fitNicknameSize(nickname: string, maxWidthPx: number, basePx: number): number {
  const em = textEm(nickname);
  const fit = em > 0 ? maxWidthPx / em : basePx;
  return Math.round(Math.max(Math.min(basePx, fit), basePx * 0.55));
}

/** Largest size ≤ base at which the longest word of `text` fits `maxWidthPx`, so titles wrap only between words. */
export function fitWordsSize(text: string, maxWidthPx: number, basePx: number): number {
  const longest = Math.max(...text.split(/\s+/).map(textEm), 0.01);
  return Math.floor(Math.min(basePx, (maxWidthPx * 0.97) / longest));
}

import { NICKNAME_MAX } from './constants';

// Control, zero-width, bidi, tag and other invisible characters. ZWJ (U+200D) is handled separately.
const STRIP = /[\u0000-\u001F\u007F-\u009F\u061C\u180E\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB\u{E0000}-\u{E007F}]/gu;
// ZWJ is kept only inside emoji sequences (👨‍👩‍👧); anywhere else it is invisible noise.
const STRAY_ZWJ = /(?<!\p{Extended_Pictographic}\uFE0F?)\u200D|\u200D(?!\p{Extended_Pictographic})/gu;
// At most two combining marks per character, so "Zalgo" names can't overflow cards.
const MARK_PILE = /(\p{M}{2})\p{M}+/gu;

/** Clean a player-entered name. Returns null when nothing usable is left. */
export function sanitiseNickname(raw: string, max = NICKNAME_MAX): string | null {
  const cleaned = raw.replace(STRIP, '').replace(STRAY_ZWJ, '').replace(MARK_PILE, '$1').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return Array.from(cleaned).slice(0, max).join('').trim() || null;
}

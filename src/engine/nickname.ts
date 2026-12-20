import { NICKNAME_MAX } from './constants';

// Control chars, zero-width and bidi-override characters.
const STRIP = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

/** Clean a player-entered name. Returns null when nothing usable is left. */
export function sanitiseNickname(raw: string, max = NICKNAME_MAX): string | null {
  const cleaned = raw.replace(STRIP, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return null;
  return Array.from(cleaned).slice(0, max).join('').trim() || null;
}

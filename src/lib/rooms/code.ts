import { CODE_ALPHABET, CODE_LENGTH } from '@/engine/constants';

/** A room code: 6 characters from the unambiguous alphabet (no 0/O/1/I). */
export function generateCode(random: () => number): string {
  let out = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    out += CODE_ALPHABET[Math.min(CODE_ALPHABET.length - 1, Math.floor(random() * CODE_ALPHABET.length))];
  }
  return out;
}

const VALID = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Uppercases and strips spaces from a typed code; null when it can't be a room code. */
export function normaliseCode(raw: string): string | null {
  const code = raw.replace(/\s+/g, '').toUpperCase();
  return VALID.test(code) ? code : null;
}

import { it, expect } from 'vitest';
import { CODE_ALPHABET, CODE_LENGTH } from '@/engine/constants';
import { generateCode, normaliseCode } from './code';

it('generates 6 chars from the unambiguous alphabet', () => {
  let i = 0;
  const seq = [0, 0.999999, 0.5, 0.1, 0.9, 0.3];
  const code = generateCode(() => seq[i++ % seq.length]);
  expect(code).toHaveLength(CODE_LENGTH);
  expect(code[0]).toBe(CODE_ALPHABET[0]);
  expect(code[1]).toBe(CODE_ALPHABET[CODE_ALPHABET.length - 1]);
  for (let n = 0; n < 200; n++) expect(generateCode(Math.random)).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
});

it('normalises typed codes', () => {
  expect(normaliseCode(' abc def ')).toBe('ABCDEF');
  expect(normaliseCode('abc12d')).toBeNull(); // 1 is not in the alphabet
  expect(normaliseCode('ABCDE')).toBeNull();
});

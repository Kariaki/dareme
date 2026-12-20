import { it, expect } from 'vitest';
import { sanitiseNickname } from './nickname';

it('sanitises nicknames', () => {
  expect(sanitiseNickname('  Tomi  ')).toBe('Tomi');
  expect(sanitiseNickname('a'.repeat(30))).toHaveLength(20);
  expect(sanitiseNickname('Ada\u0000\u200B')).toBe('Ada');
  expect(sanitiseNickname('   ')).toBeNull();
  expect(sanitiseNickname('<script>x</script>')).toBe('<script>x</script>'.slice(0, 20));
});

it('does not split an emoji when truncating', () => {
  const name = 'a'.repeat(19) + '🎄🎄';
  const out = sanitiseNickname(name)!;
  expect(Array.from(out)).toHaveLength(20);
  expect(out.endsWith('🎄')).toBe(true);
});

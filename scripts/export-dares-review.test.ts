import { it, expect } from 'vitest';
import { renderReview } from './export-dares-review';
import { DARES } from '@/content/dares';

it('review sheet lists every dare under each of its modes', () => {
  const md = renderReview(DARES);
  for (const d of DARES) {
    const rows = md.split('\n').filter((l) => l.startsWith(`| ${d.id} |`));
    expect(rows.length, d.id).toBe(d.modes.length);
  }
  expect(md).toContain('## Solo');
  expect(md).toContain('### Chill');
  expect(md).toContain(`${DARES.length} dares`);
});

it('escapes pipes so tables stay intact', () => {
  const md = renderReview([{ ...DARES[0], text: 'a | b' }]);
  expect(md).toContain('a \\| b');
});

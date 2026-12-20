// Prints the dare review sheet as markdown: `npm run dares:review` writes docs/DARES_REVIEW.md.
import { pathToFileURL } from 'node:url';
import { DARES } from '@/content/dares';
import { DIFFICULTIES, MODES, POINTS } from '@/engine/constants';
import type { Dare } from '@/engine/types';

const cell = (s = '') => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const players = (d: Dare) => (d.minPlayers === 1 ? 'anyone' : `${d.minPlayers}+ players`);

export function renderReview(dares: Dare[]): string {
  const out: string[] = [
    '# Dare review sheet',
    '',
    `${dares.length} dares. Generated from \`src/content/dares.ts\` by \`npm run dares:review\`; do not edit by hand.`,
    '',
    'How to review: note changes by id (for example "d042: too mean, cut" or "d017: reword to …").',
    'A dare appears once under every mode it can come up in. Points: Chill 50, Spicy 75, Chaos 100.',
    'WhatsApp extras are optional: the app only opens WhatsApp with the message ready, the player decides to send.',
    '',
    '| Mode | Chill | Spicy | Chaos |',
    '|---|---|---|---|',
    ...MODES.map((m) => `| ${title(m)} | ${DIFFICULTIES.map((d) => dares.filter((x) => x.modes.includes(m) && x.difficulty === d).length).join(' | ')} |`),
    '',
  ];
  for (const mode of MODES) {
    out.push(`## ${title(mode)}`, '');
    for (const diff of DIFFICULTIES) {
      const group = dares.filter((d) => d.modes.includes(mode) && d.difficulty === diff);
      if (!group.length) continue;
      out.push(`### ${title(diff)} (${group.length})`, '', '| Id | Dare | Instructions | Category | Points | Who | Seconds | WhatsApp extra |', '|---|---|---|---|---|---|---|---|');
      for (const d of group) {
        const wa = d.whatsapp ? `${d.whatsapp.label}: “${d.whatsapp.message}”` : '';
        out.push(`| ${d.id} | ${cell(d.text)} | ${cell(d.instructions)} | ${d.category} | ${POINTS[d.difficulty]} | ${players(d)} | ${d.durationSec} | ${cell(wa)} |`);
      }
      out.push('');
    }
  }
  return out.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(renderReview(DARES));
}

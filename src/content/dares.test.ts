import { describe, it, expect } from 'vitest';
import { DARES } from './dares';
import { DareSchema } from '@/engine/schemas';
import { CATEGORIES, DIFFICULTIES, MODES } from '@/engine/constants';
import type { Dare, Difficulty, Mode } from '@/engine/types';

const count = (pred: (d: Dare) => boolean) => DARES.filter(pred).length;

// The fewest players each mode can start with (family can be played solo).
const MIN_ACTIVE: Record<Mode, number> = { solo: 1, family: 1, friends: 2, couples: 2 };
const POOL: Record<Difficulty, Difficulty[]> = {
  chill: ['chill'],
  spicy: ['chill', 'spicy'],
  chaos: ['chill', 'spicy', 'chaos'],
};

/** Words that must never appear in a dare (master spec §14 safety rules). */
export const BANNED =
  /\b(drink|drinks|drinking|alcohol|shot|shots|beer|wine|palm ?wine|kiss|kissing|strip|money|cash|naira|pay|buy|bet|gamble|stranger|strangers|naked|nude|sex|sexy|smoke|weed|dare someone to touch|phone number|password|address)\b/i;

describe('dare content', () => {
  it('meets distribution targets', () => {
    expect(DARES.length).toBeGreaterThanOrEqual(120);
    expect(count((d) => d.difficulty === 'chill')).toBeGreaterThanOrEqual(45);
    expect(count((d) => d.difficulty === 'spicy')).toBeGreaterThanOrEqual(40);
    expect(count((d) => d.difficulty === 'chaos')).toBeGreaterThanOrEqual(30);
    for (const c of CATEGORIES) expect(count((d) => d.category === c), c).toBeGreaterThanOrEqual(10);
    expect(count((d) => d.modes.includes('solo') && d.minPlayers === 1)).toBeGreaterThanOrEqual(60);
    expect(count((d) => d.modes.includes('friends'))).toBeGreaterThanOrEqual(90);
    expect(count((d) => d.modes.includes('couples') && d.tags.includes('two_player'))).toBeGreaterThanOrEqual(25);
    expect(count((d) => d.modes.includes('family') && d.tags.includes('family_safe'))).toBeGreaterThanOrEqual(35);
  });

  it('has at least 25 eligible dares for every mode and difficulty pool', () => {
    for (const mode of MODES) {
      for (const difficulty of DIFFICULTIES) {
        const n = count(
          (d) => d.modes.includes(mode) && POOL[difficulty].includes(d.difficulty) && d.minPlayers <= MIN_ACTIVE[mode],
        );
        expect(n, `${mode}/${difficulty}`).toBeGreaterThanOrEqual(25);
      }
    }
  });

  it('every dare validates and ids are unique and sequential', () => {
    DARES.forEach((d) => expect(DareSchema.parse(d)).toEqual(d));
    DARES.forEach((d, i) => expect(d.id).toBe(`d${String(i + 1).padStart(3, '0')}`));
  });

  it('text length limits', () => {
    for (const d of DARES) {
      expect(d.text.length, d.id).toBeLessThanOrEqual(140);
      expect((d.instructions ?? '').length, d.id).toBeLessThanOrEqual(120);
    }
  });

  it('content lint blocks banned themes', () => {
    const hits = DARES.filter((d) =>
      BANNED.test([d.text, d.instructions, d.whatsapp?.label, d.whatsapp?.message].filter(Boolean).join(' ')),
    ).map((d) => d.id);
    expect(hits).toEqual([]);
    // the lint itself catches what it should
    expect(BANNED.test('Take a shot of zobo')).toBe(true);
    expect(BANNED.test('Ask a stranger for directions')).toBe(true);
    expect(BANNED.test('Send me money')).toBe(true);
    expect(BANNED.test('Take a screenshot of your best photo')).toBe(false);
  });

  it('family dares are family_safe', () => {
    for (const d of DARES.filter((x) => x.modes.includes('family'))) {
      expect(d.tags, d.id).toContain('family_safe');
      expect(d.category, d.id).not.toBe('couples');
    }
  });

  it('couples-mode dares are tagged two_player and couples dares stay in couples mode', () => {
    for (const d of DARES.filter((x) => x.modes.includes('couples'))) expect(d.tags, d.id).toContain('two_player');
    for (const d of DARES.filter((x) => x.category === 'couples')) expect(d.modes, d.id).toEqual(['couples']);
  });

  it('solo-able dares need only one player, and minPlayers fits the mode', () => {
    for (const d of DARES) {
      if (d.modes.includes('solo')) expect(d.minPlayers, d.id).toBe(1);
      if (d.modes.includes('couples')) expect(d.minPlayers, d.id).toBeLessThanOrEqual(2);
    }
  });

  it('WhatsApp actions are labelled optional', () => {
    for (const d of DARES.filter((x) => x.whatsapp)) expect(d.whatsapp!.label, d.id).toMatch(/optional/i);
  });

  it('no two dares share the same text', () => {
    const texts = DARES.map((d) => d.text.toLowerCase());
    expect(new Set(texts).size).toBe(texts.length);
  });
});

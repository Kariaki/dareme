import { it, expect } from 'vitest';
import { PERSONAS } from './personas';
import type { PersonaId } from './types';

const IDS: PersonaId[] = ['fearless_legend', 'professional_chicken', 'minister_of_excuses', 'christmas_menace',
  'main_character', 'group_chat_villain', 'santas_favourite', 'detty_champion', 'warming_up'];

it('every persona has metadata with hex colours', () => {
  for (const id of IDS) {
    const p = PERSONAS[id];
    expect(p.id).toBe(id);
    expect(p.title.length).toBeGreaterThan(0);
    expect(p.tagline.length).toBeGreaterThan(0);
    Object.values(p.colors).forEach((c) => expect(c).toMatch(/^#[0-9A-F]{6}$/i));
  }
  expect(Object.keys(PERSONAS).sort()).toEqual([...IDS].sort());
});

it('uses the master spec lines', () => {
  expect(PERSONAS.christmas_menace.title).toBe('The Christmas Menace');
  expect(PERSONAS.christmas_menace.tagline).toBe('You came for Christmas and left with a reputation.');
});

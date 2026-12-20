import type { PersonaId } from './types';

export type PersonaMotif = 'jagged' | 'geometry' | 'type' | 'abstract' | 'spotlight' | 'contrast' | 'warm' | 'numbers' | 'none';

export interface PersonaMeta {
  id: PersonaId;
  title: string;
  tagline: string;
  colors: { bg: string; fg: string; accent: string };
  motif: PersonaMotif;
}

// Titles and taglines from master spec §11. Colours follow its per-persona notes.
export const PERSONAS: Record<PersonaId, PersonaMeta> = {
  christmas_menace: {
    id: 'christmas_menace', title: 'The Christmas Menace',
    tagline: 'You came for Christmas and left with a reputation.',
    colors: { bg: '#FF3B3B', fg: '#0B0B0B', accent: '#F9F5E6' }, motif: 'jagged',
  },
  detty_champion: {
    id: 'detty_champion', title: 'Detty December Champion',
    tagline: "December didn't stand a chance.",
    colors: { bg: '#0E6B4D', fg: '#F9F5E6', accent: '#FFC700' }, motif: 'geometry',
  },
  minister_of_excuses: {
    id: 'minister_of_excuses', title: 'Minister of Excuses',
    tagline: 'Your explanations had more creativity than the dares.',
    colors: { bg: '#7A5AFB', fg: '#F9F5E6', accent: '#0B0B0B' }, motif: 'type',
  },
  professional_chicken: {
    id: 'professional_chicken', title: 'Professional Chicken',
    tagline: 'You protected your peace. Consistently.',
    colors: { bg: '#FFC700', fg: '#0B0B0B', accent: '#F9F5E6' }, motif: 'abstract',
  },
  main_character: {
    id: 'main_character', title: 'Main Character of the Season',
    tagline: 'Some people came to play. You came to headline.',
    colors: { bg: '#FF6FB5', fg: '#0B0B0B', accent: '#FF3B3B' }, motif: 'spotlight',
  },
  group_chat_villain: {
    id: 'group_chat_villain', title: 'Group Chat Villain',
    tagline: 'The group chat will remember you.',
    colors: { bg: '#0B0B0B', fg: '#F9F5E6', accent: '#7A5AFB' }, motif: 'contrast',
  },
  santas_favourite: {
    id: 'santas_favourite', title: "Santa's Favourite",
    tagline: 'Somebody had to keep December wholesome.',
    colors: { bg: '#F9F5E6', fg: '#0E6B4D', accent: '#FFC700' }, motif: 'warm',
  },
  fearless_legend: {
    id: 'fearless_legend', title: 'Fearless Legend',
    tagline: 'Not a single retreat. Respect.',
    colors: { bg: '#0B0B0B', fg: '#FFC700', accent: '#F9F5E6' }, motif: 'numbers',
  },
  warming_up: {
    id: 'warming_up', title: 'Still Warming Up',
    tagline: 'Play a full round to unlock your December personality.',
    colors: { bg: '#F9F5E6', fg: '#0B0B0B', accent: '#FF3B3B' }, motif: 'none',
  },
};

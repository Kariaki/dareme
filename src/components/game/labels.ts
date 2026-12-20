import type { Category, Difficulty } from '@/engine/types';

export const CATEGORY_LABEL: Record<Category, string> = {
  performance: 'Performance',
  festive: 'Festive',
  friendship: 'Friendship',
  mischief: 'Mischief',
  creativity: 'Creativity',
  kindness: 'Kindness',
  couples: 'Couples',
  family: 'Family',
};

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { chill: 'Chill', spicy: 'Spicy', chaos: 'Chaos' };

/** Poster colours per difficulty: background, text, accent. */
export const DIFFICULTY_TONE: Record<Difficulty, { bg: string; fg: string; chip: string }> = {
  chill: { bg: 'bg-pine', fg: 'text-cream', chip: 'bg-cream text-ink' },
  spicy: { bg: 'bg-yellow', fg: 'text-ink', chip: 'bg-ink text-yellow' },
  chaos: { bg: 'bg-cherry', fg: 'text-cream', chip: 'bg-ink text-cream' },
};

export const whatsappLink = (message: string) => `https://wa.me/?text=${encodeURIComponent(message)}`;

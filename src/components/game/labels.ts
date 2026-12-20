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

/** Dare headline size by length, so long dares still leave the buttons on a 320px screen. */
export function dareTextSize(text: string, scale: 'reveal' | 'active' = 'reveal'): string {
  const n = text.length;
  if (scale === 'active') return n <= 70 ? 'text-[clamp(1.5rem,7vw,2.25rem)]' : 'text-[clamp(1.3rem,6vw,1.9rem)]';
  if (n <= 60) return 'text-[clamp(1.75rem,10vw,3.25rem)]';
  if (n <= 100) return 'text-[clamp(1.6rem,8vw,2.6rem)]';
  return 'text-[clamp(1.4rem,6.5vw,2.1rem)]';
}

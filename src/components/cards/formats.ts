export type CardFormat = 'story' | 'portrait' | 'square';

/** Real export sizes. Preview and PNG use the same numbers. */
export const CARD_SIZES: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  portrait: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
};

export const CARD_FORMATS: readonly CardFormat[] = ['story', 'portrait', 'square'];

export const FORMAT_LABELS: Record<CardFormat, string> = {
  story: 'Status 9:16',
  portrait: 'Feed 4:5',
  square: 'Square 1:1',
};

import type { AvatarId } from '@/engine/types';

// Abstract placeholder avatars (emoji on palette colours) until real artwork lands.
export const AVATARS: { id: AvatarId; emoji: string; bg: string }[] = [
  { id: 'crown', emoji: '👑', bg: '#FFC700' },
  { id: 'bolt', emoji: '⚡', bg: '#FF3B3B' },
  { id: 'tree', emoji: '🎄', bg: '#0E6B4D' },
  { id: 'star', emoji: '⭐', bg: '#7A5AFB' },
  { id: 'shades', emoji: '😎', bg: '#FF6FB5' },
  { id: 'mic', emoji: '🎤', bg: '#F9F5E6' },
  { id: 'gift', emoji: '🎁', bg: '#FF3B3B' },
  { id: 'fire', emoji: '🔥', bg: '#FFC700' },
  { id: 'disco', emoji: '🪩', bg: '#7A5AFB' },
  { id: 'jollof', emoji: '🍛', bg: '#0E6B4D' },
  { id: 'palm', emoji: '🌴', bg: '#25D366' },
  { id: 'party', emoji: '🎉', bg: '#FF6FB5' },
];

export const DEFAULT_AVATAR: AvatarId = AVATARS[0].id;
export const avatarById = (id: AvatarId) => AVATARS.find((a) => a.id === id) ?? AVATARS[0];

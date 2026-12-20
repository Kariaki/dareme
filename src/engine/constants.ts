import type { Category, Difficulty, Mode, RoundCount } from './types';

export const POINTS: Record<Difficulty, number> = { chill: 50, spicy: 75, chaos: 100 };
export const DIFFICULTIES: readonly Difficulty[] = ['chill', 'spicy', 'chaos'];
export const CATEGORIES: readonly Category[] = [
  'performance', 'festive', 'friendship', 'mischief', 'creativity', 'kindness', 'couples', 'family',
];
export const MODES: readonly Mode[] = ['solo', 'friends', 'couples', 'family'];
export const ROUND_OPTIONS: readonly RoundCount[] = [5, 10, 20];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const COUPLES_PLAYERS = 2;
export const MIN_RESOLVED_FOR_PERSONA = 5;
export const NICKNAME_MAX = 20;

export const ROOM_TTL_MS = 24 * 60 * 60 * 1000;
export const CHALLENGE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const GRACE_MS = 120_000;
export const IDLE_SKIP_MS = 90_000;
export const HOST_ABSENT_MS = 60_000;

export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;

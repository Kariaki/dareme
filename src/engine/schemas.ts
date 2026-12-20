import { z } from 'zod';
import type { Action, Dare, GameConfig, GameState } from './types';

export const DifficultySchema = z.enum(['chill', 'spicy', 'chaos']);
export const CategorySchema = z.enum([
  'performance', 'festive', 'friendship', 'mischief', 'creativity', 'kindness', 'couples', 'family',
]);
export const ModeSchema = z.enum(['solo', 'friends', 'couples', 'family']);
export const RoundCountSchema = z.union([z.literal(5), z.literal(10), z.literal(20)]);

export const DareSchema = z.object({
  id: z.string().regex(/^d\d{3}$/),
  text: z.string().min(1).max(140),
  instructions: z.string().max(120).optional(),
  category: CategorySchema,
  difficulty: DifficultySchema,
  modes: z.array(ModeSchema).min(1),
  durationSec: z.number().int().min(10).max(120),
  minPlayers: z.number().int().min(1).max(10),
  tags: z.array(z.string()),
  whatsapp: z.object({ label: z.string().min(1), message: z.string().min(1) }).optional(),
}) satisfies z.ZodType<Dare>;

export const GameConfigSchema = z.object({
  mode: ModeSchema,
  difficulty: DifficultySchema,
  rounds: RoundCountSchema,
  timer: z.boolean(),
}) satisfies z.ZodType<GameConfig>;

const PlayerSlotSchema = z.object({
  id: z.string().min(1),
  nickname: z.string().min(1).max(40),
  avatar: z.string(),
  joinOrder: z.number().int().min(0),
  connected: z.boolean(),
  left: z.boolean(),
});

const TurnSchema = z.object({
  id: z.string(),
  round: z.number().int().min(1),
  playerId: z.string(),
  dareId: z.string().nullable(),
  status: z.enum(['awaiting_player', 'revealed', 'accepted', 'completed', 'skipped', 'timed_out']),
  wasAccepted: z.boolean(),
  points: z.number().int().min(0),
  revealedAt: z.number().nullable(),
  resolvedAt: z.number().nullable(),
});

export const GameStateSchema = z.object({
  v: z.literal(1),
  id: z.string(),
  config: GameConfigSchema,
  seed: z.number().int(),
  rng: z.number().int(),
  hostId: z.string(),
  status: z.enum(['waiting', 'starting', 'in_progress', 'completed', 'expired']),
  players: z.array(PlayerSlotSchema),
  round: z.number().int().min(0),
  turns: z.array(TurnSchema),
  tally: z.record(z.string(), z.object({
    score: z.number().int().min(0),
    currentStreak: z.number().int().min(0),
    longestStreak: z.number().int().min(0),
  })),
  usedDareIds: z.array(z.string()),
  createdAt: z.number(),
  updatedAt: z.number(),
}) satisfies z.ZodType<GameState>;

const by = z.string().min(1);
const turnId = z.string().min(1);
export const ActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('JOIN'), player: z.object({ id: z.string().min(1), nickname: z.string(), avatar: z.string() }) }),
  z.object({ type: z.literal('LEAVE'), by }),
  z.object({ type: z.literal('SET_CONNECTED'), playerId: z.string().min(1), connected: z.boolean() }),
  z.object({ type: z.literal('TRANSFER_HOST'), to: z.string().min(1) }),
  z.object({ type: z.literal('START'), by }),
  z.object({ type: z.literal('REVEAL'), by, turnId }),
  z.object({ type: z.literal('ACCEPT'), by, turnId }),
  z.object({ type: z.literal('COMPLETE'), by, turnId }),
  z.object({ type: z.literal('SKIP'), by, turnId }),
  z.object({ type: z.literal('TIME_UP'), by, turnId }),
  z.object({ type: z.literal('HOST_SKIP'), by, turnId }),
  z.object({ type: z.literal('EXPIRE') }),
]) satisfies z.ZodType<Action>;

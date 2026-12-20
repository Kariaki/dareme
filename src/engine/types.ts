// Shared contracts for every track. FROZEN: tell the lead before changing.

export type Difficulty = 'chill' | 'spicy' | 'chaos';
export type Category =
  | 'performance' | 'festive' | 'friendship' | 'mischief'
  | 'creativity' | 'kindness' | 'couples' | 'family';
export type Mode = 'solo' | 'friends' | 'couples' | 'family';
export type RoundCount = 5 | 10 | 20;
export type AvatarId = string; // id from src/content/avatars.ts

export interface Dare {
  id: string;               // 'd001'…
  text: string;             // the dare, ≤ 140 chars
  instructions?: string;    // supporting line, ≤ 120 chars
  category: Category;
  difficulty: Difficulty;
  modes: Mode[];
  durationSec: number;      // 10–120
  minPlayers: number;       // 1 for solo-able
  tags: string[];           // e.g. 'family_safe', 'two_player'
  whatsapp?: { label: string; message: string }; // optional voluntary action
}

export interface GameConfig { mode: Mode; difficulty: Difficulty; rounds: RoundCount; timer: boolean; }

export interface PlayerSlot {
  id: string; nickname: string; avatar: AvatarId;
  joinOrder: number; connected: boolean; left: boolean;
}

export type GameStatus = 'waiting' | 'starting' | 'in_progress' | 'completed' | 'expired';
export type TurnStatus = 'awaiting_player' | 'revealed' | 'accepted' | 'completed' | 'skipped' | 'timed_out';

export interface Turn {
  id: string;               // `${round}:${playerId}`
  round: number;            // 1-based
  playerId: string;
  dareId: string | null;    // set on REVEAL
  status: TurnStatus;
  wasAccepted: boolean;     // true once ACCEPTed (for accepted-but-not-completed)
  points: number;
  revealedAt: number | null;
  resolvedAt: number | null;
}

export interface PlayerTally { score: number; currentStreak: number; longestStreak: number; }

export interface GameState {
  v: 1;
  id: string;               // session id
  config: GameConfig;
  seed: number;
  rng: number;              // current PRNG state
  hostId: string;
  status: GameStatus;
  players: PlayerSlot[];
  round: number;            // 0 before start
  turns: Turn[];            // append-only; last one is current while in_progress
  tally: Record<string, PlayerTally>;
  usedDareIds: string[];
  createdAt: number;
  updatedAt: number;
}

/**
 * Client-sendable (the server sets `by` from the caller, never from the body):
 *   LEAVE, START, REVEAL, ACCEPT, COMPLETE, SKIP, TIME_UP, HOST_SKIP.
 * SERVER-INTERNAL ONLY (no actor to authorise, so they must never be accepted from a client body):
 *   JOIN (via the join route), SET_CONNECTED, TRANSFER_HOST (presence rules), EXPIRE.
 */
export type ClientActionType = 'LEAVE' | 'START' | 'REVEAL' | 'ACCEPT' | 'COMPLETE' | 'SKIP' | 'TIME_UP' | 'HOST_SKIP';

export type Action =
  | { type: 'JOIN'; player: Omit<PlayerSlot, 'joinOrder' | 'connected' | 'left'> }
  | { type: 'LEAVE'; by: string }
  | { type: 'SET_CONNECTED'; playerId: string; connected: boolean }
  | { type: 'TRANSFER_HOST'; to: string }
  | { type: 'START'; by: string }
  | { type: 'REVEAL'; by: string; turnId: string }
  | { type: 'ACCEPT'; by: string; turnId: string }
  | { type: 'COMPLETE'; by: string; turnId: string }
  | { type: 'SKIP'; by: string; turnId: string }
  | { type: 'TIME_UP'; by: string; turnId: string }   // current player or host
  | { type: 'HOST_SKIP'; by: string; turnId: string } // host only → timed_out
  | { type: 'EXPIRE' };

export type EngineError =
  | 'invalid_transition' | 'not_your_turn' | 'not_host' | 'stale_turn'
  | 'room_full' | 'not_waiting' | 'too_few_players' | 'unknown_player' | 'bad_nickname';

export type ApplyResult = { ok: true; state: GameState } | { ok: false; error: EngineError };

export type PersonaId =
  | 'fearless_legend' | 'professional_chicken' | 'minister_of_excuses' | 'christmas_menace'
  | 'main_character' | 'group_chat_villain' | 'santas_favourite' | 'detty_champion' | 'warming_up';

export interface PlayerStats {
  presented: number; accepted: number; completed: number; skipped: number; timedOut: number;
  abandoned: number;        // accepted, then skipped/timed out
  resolved: number;         // completed + skipped + timedOut
  completionRate: number;   // completed / resolved, 0 when resolved = 0
  skipRate: number;         // (skipped + timedOut) / resolved
  completedByCategory: Record<Category, number>;
  completedByDifficulty: Record<Difficulty, number>;
  longestStreak: number; points: number;
  rank: number | null;      // multiplayer only, 1-based, ties share rank
  playerCount: number;
  favouriteCategory: Category | null; // most completed; tie → order in CATEGORIES
}

export interface PlayerResult {
  playerId: string; nickname: string; avatar: AvatarId;
  personaId: PersonaId; stats: PlayerStats;
}

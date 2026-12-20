import type { AvatarId, EngineError, GameState, Mode, Turn } from '@/engine/types';
import { computeAllResults } from '@/engine/persona';
import type { PlayerResult } from '@/engine/types';

export interface RoomRecord {
  roomId: string;
  code: string;
  name: string;
  mode: Mode;
  expiresAt: number;
  sessionId: string;
  state: GameState;
  version: number;
}

export type SaveResult = { ok: true; version: number } | { ok: false; reason: 'conflict' };

/**
 * Storage for rooms. The live game is one JSON state + a version number;
 * `saveState` is a compare-and-set on that version, so concurrent writers can't both win.
 * `insertRoom` uses `state.hostId` as the host player's id and `state.id` as the session id.
 */
export interface RoomRepo {
  insertRoom(r: Omit<RoomRecord, 'roomId' | 'sessionId' | 'version'>, host: { ownerId: string }): Promise<RoomRecord | 'code_taken'>;
  getByCode(code: string): Promise<RoomRecord | null>;
  getBySessionId(sessionId: string): Promise<RoomRecord | null>;
  findPlayerId(roomId: string, ownerId: string): Promise<string | null>;
  insertPlayer(roomId: string, ownerId: string, nickname: string, avatar: AvatarId): Promise<string>;
  saveState(sessionId: string, state: GameState, expectedVersion: number): Promise<SaveResult>;
  touch(roomId: string, playerId: string, now: number): Promise<void>;
  lastSeen(roomId: string): Promise<Record<string, number>>;
  recordTurnsAndResults(sessionId: string, state: GameState): Promise<void>;
}

export type RoomError = 'not_found' | 'expired' | 'room_full' | 'in_progress' | 'bad_nickname' | 'unauthorised' | EngineError;

interface MemRoom { rec: RoomRecord; players: { id: string; ownerId: string }[]; seen: Record<string, number> }

/** In-memory repo for tests and local experiments. Every read returns a copy. */
export class MemoryRoomRepo implements RoomRepo {
  private rooms = new Map<string, MemRoom>(); // by code
  private turns = new Map<string, Map<string, Turn>>(); // sessionId → turnId → turn
  private results = new Map<string, Map<string, PlayerResult>>();
  private seq = 0;

  async insertRoom(r: Omit<RoomRecord, 'roomId' | 'sessionId' | 'version'>, host: { ownerId: string }): Promise<RoomRecord | 'code_taken'> {
    if (this.rooms.has(r.code)) return 'code_taken';
    const rec: RoomRecord = { ...structuredClone(r), roomId: `room-${++this.seq}`, sessionId: r.state.id, version: 0 };
    this.rooms.set(r.code, { rec, players: [{ id: r.state.hostId, ownerId: host.ownerId }], seen: {} });
    return structuredClone(rec);
  }

  async getByCode(code: string): Promise<RoomRecord | null> {
    const room = this.rooms.get(code);
    return room ? structuredClone(room.rec) : null;
  }

  async getBySessionId(sessionId: string): Promise<RoomRecord | null> {
    const room = this.bySession(sessionId);
    return room ? structuredClone(room.rec) : null;
  }

  private byRoomId(roomId: string): MemRoom | undefined {
    for (const r of this.rooms.values()) if (r.rec.roomId === roomId) return r;
    return undefined;
  }

  private bySession(sessionId: string): MemRoom | undefined {
    for (const r of this.rooms.values()) if (r.rec.sessionId === sessionId) return r;
    return undefined;
  }

  async findPlayerId(roomId: string, ownerId: string): Promise<string | null> {
    return this.byRoomId(roomId)?.players.find((p) => p.ownerId === ownerId)?.id ?? null;
  }

  async insertPlayer(roomId: string, ownerId: string): Promise<string> {
    const room = this.byRoomId(roomId);
    if (!room) throw new Error('no such room');
    const existing = room.players.find((p) => p.ownerId === ownerId);
    if (existing) return existing.id;
    const id = `player-${++this.seq}`;
    room.players.push({ id, ownerId });
    return id;
  }

  async saveState(sessionId: string, state: GameState, expectedVersion: number): Promise<SaveResult> {
    // No await between the check and the write: this block is atomic in JS.
    const room = this.bySession(sessionId);
    if (!room || room.rec.version !== expectedVersion) return { ok: false, reason: 'conflict' };
    room.rec = { ...room.rec, state: structuredClone(state), version: expectedVersion + 1 };
    return { ok: true, version: room.rec.version };
  }

  async touch(roomId: string, playerId: string, now: number): Promise<void> {
    const room = this.byRoomId(roomId);
    if (room) room.seen[playerId] = now;
  }

  async lastSeen(roomId: string): Promise<Record<string, number>> {
    return { ...(this.byRoomId(roomId)?.seen ?? {}) };
  }

  async recordTurnsAndResults(sessionId: string, state: GameState): Promise<void> {
    const turns = this.turns.get(sessionId) ?? new Map<string, Turn>();
    for (const t of state.turns) if (t.resolvedAt !== null) turns.set(t.id, structuredClone(t));
    this.turns.set(sessionId, turns);
    if (state.status === 'completed') {
      const results = new Map<string, PlayerResult>();
      for (const r of computeAllResults(state)) results.set(r.playerId, r);
      this.results.set(sessionId, results);
    }
  }

  /** Test helpers. */
  recordedTurns(sessionId: string): Turn[] {
    return [...(this.turns.get(sessionId)?.values() ?? [])];
  }
  recordedResults(sessionId: string): PlayerResult[] {
    return [...(this.results.get(sessionId)?.values() ?? [])];
  }
  setLastSeen(roomId: string, seen: Record<string, number>): void {
    const room = this.byRoomId(roomId);
    if (room) room.seen = { ...seen };
  }
}

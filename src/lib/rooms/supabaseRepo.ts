import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { computeAllResults } from '@/engine/persona';
import type { AvatarId, GameState, Mode } from '@/engine/types';
import { createAdminClient } from '@/lib/supabase/admin';
import type { RoomRecord, RoomRepo, SaveResult } from './repo';

const UNIQUE_VIOLATION = '23505';
const iso = (ms: number) => new Date(ms).toISOString();

interface RoomRow {
  id: string; code: string; name: string; mode: Mode; expires_at: string;
  game_sessions: { id: string; state: GameState; version: number } | { id: string; state: GameState; version: number }[] | null;
}

function fail(what: string, error: { message: string } | null): never {
  throw new Error(`${what}: ${error?.message ?? 'unknown error'}`);
}

function toRecord(data: RoomRow | null): RoomRecord | null {
  if (!data) return null;
  const session = Array.isArray(data.game_sessions) ? data.game_sessions[0] : data.game_sessions;
  if (!session) return null;
  return {
    roomId: data.id, code: data.code, name: data.name, mode: data.mode, expiresAt: Date.parse(data.expires_at),
    sessionId: session.id, state: session.state, version: session.version,
  };
}

/** Production repo: Supabase Postgres through the service-role client (server only). */
export class SupabaseRoomRepo implements RoomRepo {
  constructor(private db: SupabaseClient = createAdminClient()) {}

  async insertRoom(r: Omit<RoomRecord, 'roomId' | 'sessionId' | 'version'>, host: { ownerId: string }): Promise<RoomRecord | 'code_taken'> {
    const { data: room, error } = await this.db
      .from('rooms')
      .insert({ code: r.code, name: r.name, mode: r.mode, status: r.state.status, expires_at: iso(r.expiresAt) })
      .select('id')
      .single();
    if (error?.code === UNIQUE_VIOLATION) return 'code_taken';
    if (error || !room) fail('insert room', error);
    try {
      const hostSlot = r.state.players.find((p) => p.id === r.state.hostId)!;
      const p = await this.db.from('players').insert({
        id: hostSlot.id, room_id: room.id, owner_id: host.ownerId, nickname: hostSlot.nickname, avatar: hostSlot.avatar,
      });
      if (p.error) fail('insert host', p.error);
      const s = await this.db.from('game_sessions').insert({ id: r.state.id, room_id: room.id, state: r.state, version: 0, status: r.state.status });
      if (s.error) fail('insert session', s.error);
      const h = await this.db.from('rooms').update({ host_player_id: hostSlot.id }).eq('id', room.id);
      if (h.error) fail('set host', h.error);
    } catch (e) {
      await this.db.from('rooms').delete().eq('id', room.id); // cascades
      throw e;
    }
    return { ...r, roomId: room.id, sessionId: r.state.id, version: 0 };
  }

  async getByCode(code: string): Promise<RoomRecord | null> {
    const { data, error } = await this.db
      .from('rooms')
      .select('id, code, name, mode, expires_at, game_sessions(id, state, version)')
      .eq('code', code)
      .maybeSingle<RoomRow>();
    if (error) fail('get room', error);
    return toRecord(data);
  }

  async getBySessionId(sessionId: string): Promise<RoomRecord | null> {
    const { data, error } = await this.db
      .from('rooms')
      .select('id, code, name, mode, expires_at, game_sessions!inner(id, state, version)')
      .eq('game_sessions.id', sessionId)
      .maybeSingle<RoomRow>();
    if (error) fail('get room by session', error);
    return toRecord(data);
  }


  async findPlayerId(roomId: string, ownerId: string): Promise<string | null> {
    const { data, error } = await this.db.from('players').select('id').eq('room_id', roomId).eq('owner_id', ownerId).maybeSingle<{ id: string }>();
    if (error) fail('find player', error);
    return data?.id ?? null;
  }

  async insertPlayer(roomId: string, ownerId: string, nickname: string, avatar: AvatarId): Promise<string> {
    const { data, error } = await this.db
      .from('players')
      .upsert({ room_id: roomId, owner_id: ownerId, nickname, avatar }, { onConflict: 'room_id,owner_id', ignoreDuplicates: false })
      .select('id')
      .single<{ id: string }>();
    if (error || !data) fail('insert player', error);
    return data.id;
  }

  async saveState(sessionId: string, state: GameState, expectedVersion: number): Promise<SaveResult> {
    // One UPDATE … WHERE version = expected: atomic compare-and-set in Postgres.
    const { data, error } = await this.db
      .from('game_sessions')
      .update({ state, version: expectedVersion + 1, status: state.status, updated_at: iso(state.updatedAt) })
      .eq('id', sessionId)
      .eq('version', expectedVersion)
      .select('version, room_id');
    if (error) fail('save state', error);
    const row = data?.[0] as { version: number; room_id: string } | undefined;
    if (!row) return { ok: false, reason: 'conflict' };
    // Mirror status/host on rooms for dashboards and clean-up jobs (not authoritative).
    await this.db.from('rooms').update({ status: state.status, host_player_id: state.hostId }).eq('id', row.room_id);
    return { ok: true, version: row.version };
  }

  async touch(roomId: string, playerId: string, now: number): Promise<void> {
    const { error } = await this.db.from('players').update({ last_seen_at: iso(now) }).eq('id', playerId).eq('room_id', roomId);
    if (error) fail('touch', error);
  }

  async lastSeen(roomId: string): Promise<Record<string, number>> {
    const { data, error } = await this.db.from('players').select('id, last_seen_at').eq('room_id', roomId);
    if (error) fail('last seen', error);
    return Object.fromEntries((data ?? []).map((p: { id: string; last_seen_at: string }) => [p.id, Date.parse(p.last_seen_at)]));
  }

  async recordTurnsAndResults(sessionId: string, state: GameState): Promise<void> {
    const ids = new Set(state.players.map((p) => p.id));
    const turns = state.turns
      .filter((t) => t.resolvedAt !== null)
      .map((t) => ({
        game_session_id: sessionId, player_id: ids.has(t.playerId) ? t.playerId : null, dare_id: t.dareId,
        round: t.round, status: t.status, points: t.points, resolved_at: iso(t.resolvedAt!),
      }));
    if (turns.length) {
      const { error } = await this.db.from('turns').upsert(turns, { onConflict: 'game_session_id,round,player_id' });
      if (error) fail('record turns', error);
    }
    if (state.status !== 'completed') return;
    const results = computeAllResults(state).map((r) => ({
      game_session_id: sessionId, player_id: r.playerId, persona_id: r.personaId, stats: r.stats,
    }));
    if (results.length) {
      const { error } = await this.db.from('results').upsert(results, { onConflict: 'game_session_id,player_id' });
      if (error) fail('record results', error);
    }
  }
}

let shared: SupabaseRoomRepo | null = null;
export const roomRepo = (): RoomRepo => (shared ??= new SupabaseRoomRepo());

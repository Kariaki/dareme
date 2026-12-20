// Integration test against local Supabase. Runs only with SUPABASE_IT=1 and env from .env.local:
//   SUPABASE_IT=1 node --env-file=.env.local node_modules/.bin/vitest run src/lib/rooms/supabaseRepo.int.test.ts
import { it, expect, describe, vi } from 'vitest';
import type { Turn } from '@/engine/types';
vi.mock('server-only', () => ({}));

const enabled = process.env.SUPABASE_IT === '1';

describe.skipIf(!enabled)('SupabaseRoomRepo (local Supabase)', () => {
  it('creates, joins, plays with compare-and-set and records results', async () => {
  const { SupabaseRoomRepo } = await import('./supabaseRepo');
  const { createAdminClient } = await import('@/lib/supabase/admin');
  const { act, createRoom, joinRoom } = await import('./service');
  const repo = new SupabaseRoomRepo();
  const db = createAdminClient();
  const T0 = Date.now();
  const owner = async () => {
    const { data, error } = await db.auth.admin.createUser({ email: `${crypto.randomUUID()}@example.test`, email_confirm: true });
    if (error) throw error;
    return data.user!.id;
  };

    const [o1, o2] = [await owner(), await owner()];
    const c = await createRoom(repo, { ownerId: o1, name: 'IT Crew', config: { mode: 'friends', difficulty: 'chill', rounds: 5, timer: false }, nickname: 'Ada', avatar: 'crown' }, T0);
    if ('error' in c) throw new Error(c.error);
    expect(await joinRoom(repo, { code: c.code, ownerId: o2, nickname: 'Bo', avatar: 'bolt' }, T0)).toHaveProperty('playerId');
    let res = await act(repo, { code: c.code, ownerId: o1, action: { type: 'START' } }, T0 + 1);
    if (!res.ok) throw new Error(res.error);
    const turnId = res.state.turns[0].id;
    await act(repo, { code: c.code, ownerId: o1, action: { type: 'REVEAL', turnId } }, T0 + 2);
    await act(repo, { code: c.code, ownerId: o1, action: { type: 'ACCEPT', turnId } }, T0 + 3);
    const both = await Promise.all([
      act(repo, { code: c.code, ownerId: o1, action: { type: 'COMPLETE', turnId } }, T0 + 4),
      act(repo, { code: c.code, ownerId: o1, action: { type: 'COMPLETE', turnId } }, T0 + 4),
    ]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    const rec = (await repo.getByCode(c.code))!;
    expect(rec.state.turns.filter((t) => t.status === 'completed')).toHaveLength(1);

    const owners: Record<string, string> = { [rec.state.players[0].id]: o1, [rec.state.players[1].id]: o2 };
    res = { ok: true, state: rec.state, version: rec.version };
    let t = T0 + 10;
    while (res.ok && res.state.status === 'in_progress') {
      const turn: Turn = res.state.turns.at(-1)!;
      res = turn.status === 'awaiting_player'
        ? await act(repo, { code: c.code, ownerId: owners[turn.playerId], action: { type: 'HOST_SKIP', turnId: turn.id } }, t++)
        : await act(repo, { code: c.code, ownerId: owners[turn.playerId], action: { type: 'SKIP', turnId: turn.id } }, t++);
      if (!res.ok && turn.status === 'awaiting_player') {
        // only the host may HOST_SKIP; a non-host reveals then skips
        await act(repo, { code: c.code, ownerId: owners[turn.playerId], action: { type: 'REVEAL', turnId: turn.id } }, t++);
        res = await act(repo, { code: c.code, ownerId: owners[turn.playerId], action: { type: 'SKIP', turnId: turn.id } }, t++);
      }
    }
    expect(res.ok && res.state.status).toBe('completed');
    const turns = await db.from('turns').select('dare_id, status').eq('game_session_id', rec.sessionId);
    expect(turns.data).toHaveLength(10);
    expect(turns.data!.some((x) => x.dare_id === null)).toBe(true); // host-skipped before reveal
    const results = await db.from('results').select('persona_id').eq('game_session_id', rec.sessionId);
    expect(results.data).toHaveLength(2);
    const room = await db.from('rooms').select('status').eq('code', c.code).single();
    expect(room.data!.status).toBe('completed');
  });
});

import { it, expect, describe, vi } from 'vitest';
import { ROOM_TTL_MS } from '@/engine/constants';
import type { GameConfig } from '@/engine/types';
import { MemoryRoomRepo } from './repo';
import { act, createRoom, joinRoom } from './service';

const T0 = 1_766_000_000_000;
const friends: GameConfig = { mode: 'friends', difficulty: 'spicy', rounds: 5, timer: false };

async function room(config: GameConfig = friends) {
  const repo = new MemoryRoomRepo();
  const created = await createRoom(repo, { ownerId: 'o-host', name: 'Detty Crew', config, nickname: 'Ada', avatar: 'crown' }, T0);
  if ('error' in created) throw new Error(created.error);
  return { repo, ...created };
}

describe('createRoom', () => {
  it('creates room with unique code', async () => {
    const repo = new MemoryRoomRepo();
    const real = repo.insertRoom.bind(repo);
    const spy = vi.spyOn(repo, 'insertRoom').mockImplementationOnce(async () => 'code_taken').mockImplementation(real);
    const res = await createRoom(repo, { ownerId: 'o1', name: '  <b>Crew</b>  ', config: friends, nickname: 'Ada', avatar: 'crown' }, T0);
    if ('error' in res) throw new Error(res.error);
    expect(spy).toHaveBeenCalledTimes(2);
    const rec = (await repo.getByCode(res.code))!;
    expect(rec.name).toBe('<b>Crew</b>'); // stored as text; React never renders it as HTML
    expect(rec.expiresAt).toBe(T0 + ROOM_TTL_MS);
    expect(rec.state.hostId).toBe(res.playerId);
    expect(rec.state.id).toBe(rec.sessionId);
    expect(await repo.findPlayerId(rec.roomId, 'o1')).toBe(res.playerId);
  });

  it('rejects solo mode and empty nicknames', async () => {
    const repo = new MemoryRoomRepo();
    expect(await createRoom(repo, { ownerId: 'o', name: 'x', config: { ...friends, mode: 'solo' }, nickname: 'Ada', avatar: 'crown' }, T0)).toEqual({ error: 'invalid_transition' });
    expect(await createRoom(repo, { ownerId: 'o', name: 'x', config: friends, nickname: '  \u200b ', avatar: 'crown' }, T0)).toEqual({ error: 'bad_nickname' });
  });

  it('defaults a blank room name', async () => {
    const repo = new MemoryRoomRepo();
    const res = await createRoom(repo, { ownerId: 'o', name: '   ', config: friends, nickname: 'Ada', avatar: 'crown' }, T0);
    if ('error' in res) throw new Error(res.error);
    expect((await repo.getByCode(res.code))!.name).toBe('Detty Crew');
  });
});

describe('joinRoom', () => {
  it('join errors', async () => {
    const { repo, code } = await room();
    expect(await joinRoom(repo, { code: 'ZZZZZZ', ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0)).toEqual({ error: 'not_found' });

    for (let i = 1; i < 10; i++) {
      const r = await joinRoom(repo, { code, ownerId: `o${i}`, nickname: `P${i}`, avatar: 'bolt' }, T0);
      expect(r).toHaveProperty('playerId');
    }
    expect(await joinRoom(repo, { code, ownerId: 'o11', nickname: 'Eleven', avatar: 'bolt' }, T0)).toEqual({ error: 'room_full' });

    const started = await act(repo, { code, ownerId: 'o-host', action: { type: 'START' } }, T0 + 1);
    expect(started.ok).toBe(true);
    const { repo: repo2, code: code2 } = await room();
    await joinRoom(repo2, { code: code2, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0);
    await act(repo2, { code: code2, ownerId: 'o-host', action: { type: 'START' } }, T0 + 1);
    expect(await joinRoom(repo2, { code: code2, ownerId: 'o3', nickname: 'Late', avatar: 'bolt' }, T0 + 2)).toEqual({ error: 'in_progress' });
    const back = await joinRoom(repo2, { code: code2, ownerId: 'o2', nickname: 'ignored', avatar: 'bolt' }, T0 + 3);
    expect(back).toHaveProperty('playerId');

    expect(await joinRoom(repo2, { code: code2, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0 + ROOM_TTL_MS + 1)).toEqual({ error: 'expired' });
  });

  it('couples rooms take exactly two', async () => {
    const { repo, code } = await room({ ...friends, mode: 'couples' });
    expect(await joinRoom(repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0)).toHaveProperty('playerId');
    expect(await joinRoom(repo, { code, ownerId: 'o3', nickname: 'Cy', avatar: 'bolt' }, T0)).toEqual({ error: 'room_full' });
  });

  it('rejects an empty nickname', async () => {
    const { repo, code } = await room();
    expect(await joinRoom(repo, { code, ownerId: 'o2', nickname: '   ', avatar: 'bolt' }, T0)).toEqual({ error: 'bad_nickname' });
  });

  it('a player who left can rejoin while waiting but not after start', async () => {
    const { repo, code } = await room();
    await joinRoom(repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0);
    await joinRoom(repo, { code, ownerId: 'o3', nickname: 'Cy', avatar: 'bolt' }, T0);
    await act(repo, { code, ownerId: 'o2', action: { type: 'LEAVE' } }, T0 + 1);
    expect(await joinRoom(repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0 + 2)).toHaveProperty('playerId');
    await act(repo, { code, ownerId: 'o2', action: { type: 'LEAVE' } }, T0 + 3);
    await act(repo, { code, ownerId: 'o-host', action: { type: 'START' } }, T0 + 4);
    expect(await joinRoom(repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0 + 5)).toEqual({ error: 'in_progress' });
  });
});

describe('act', () => {
  it('server sets by from caller', async () => {
    const { repo, code, playerId: hostPlayer } = await room();
    const joined = await joinRoom(repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0);
    if (!('playerId' in joined)) throw new Error('join failed');
    // o2 claims to be the host: START must still be judged as o2 (not host).
    const forged = await act(repo, { code, ownerId: 'o2', action: { type: 'START', by: hostPlayer } as never }, T0 + 1);
    expect(forged).toEqual({ ok: false, error: 'not_host' });
    const ok = await act(repo, { code, ownerId: 'o-host', action: { type: 'START' } }, T0 + 2);
    expect(ok.ok).toBe(true);
  });

  it('a family room needs two players to start (family solo is the one-phone game)', async () => {
    const { repo, code } = await room({ ...friends, mode: 'family' });
    expect(await act(repo, { code, ownerId: 'o-host', action: { type: 'START' } }, T0 + 1)).toEqual({ ok: false, error: 'too_few_players' });
    const joined = await joinRoom(repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0 + 2);
    if (!('playerId' in joined)) throw new Error('join failed');
    expect((await act(repo, { code, ownerId: 'o-host', action: { type: 'START' } }, T0 + 3)).ok).toBe(true);
  });

  it('rejects non-members and server-internal actions', async () => {
    const { repo, code } = await room();
    expect(await act(repo, { code, ownerId: 'stranger', action: { type: 'START' } }, T0)).toEqual({ ok: false, error: 'unauthorised' });
    expect(await act(repo, { code, ownerId: 'o-host', action: { type: 'EXPIRE' } as never }, T0)).toEqual({ ok: false, error: 'unauthorised' });
    expect(await act(repo, { code, ownerId: 'o-host', action: { type: 'TRANSFER_HOST' } as never }, T0)).toEqual({ ok: false, error: 'unauthorised' });
    expect(await act(repo, { code: 'ZZZZZZ', ownerId: 'o-host', action: { type: 'START' } }, T0)).toEqual({ ok: false, error: 'not_found' });
  });

  it('concurrent completes score once', async () => {
    const { repo, code } = await room();
    await joinRoom(repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0);
    const s = await act(repo, { code, ownerId: 'o-host', action: { type: 'START' } }, T0 + 1);
    if (!s.ok) throw new Error(s.error);
    const turnId = s.state.turns[0].id;
    await act(repo, { code, ownerId: 'o-host', action: { type: 'REVEAL', turnId } }, T0 + 2);
    await act(repo, { code, ownerId: 'o-host', action: { type: 'ACCEPT', turnId } }, T0 + 3);
    const [a, b] = await Promise.all([
      act(repo, { code, ownerId: 'o-host', action: { type: 'COMPLETE', turnId } }, T0 + 4),
      act(repo, { code, ownerId: 'o-host', action: { type: 'COMPLETE', turnId } }, T0 + 4),
    ]);
    const oks = [a, b].filter((r) => r.ok);
    const fails = [a, b].filter((r) => !r.ok);
    expect(oks).toHaveLength(1);
    expect(fails).toEqual([{ ok: false, error: 'stale_turn' }]);
    const rec = (await repo.getByCode(code))!;
    const hostId = rec.state.hostId;
    expect(rec.state.tally[hostId].score).toBeGreaterThan(0);
    expect(rec.state.turns.filter((t) => t.status === 'completed')).toHaveLength(1);
    expect(rec.state.tally[hostId].score).toBe(rec.state.turns[0].points);
  });

  it('records turns and results on completion', async () => {
    const { repo, code } = await room();
    await joinRoom(repo, { code, ownerId: 'o2', nickname: 'Bo', avatar: 'bolt' }, T0);
    const owners: Record<string, string> = {};
    let rec = (await repo.getByCode(code))!;
    for (const p of rec.state.players) owners[p.id] = p.id === rec.state.hostId ? 'o-host' : 'o2';
    let t = T0 + 1;
    let res = await act(repo, { code, ownerId: 'o-host', action: { type: 'START' } }, t++);
    let guard = 0;
    while (res.ok && res.state.status === 'in_progress' && guard++ < 100) {
      const turn = res.state.turns.at(-1)!;
      const who = owners[turn.playerId];
      if (turn.status === 'awaiting_player') res = await act(repo, { code, ownerId: who, action: { type: 'REVEAL', turnId: turn.id } }, t++);
      else res = await act(repo, { code, ownerId: who, action: { type: 'SKIP', turnId: turn.id } }, t++);
    }
    expect(res.ok && res.state.status).toBe('completed');
    rec = (await repo.getByCode(code))!;
    expect(repo.recordedTurns(rec.sessionId)).toHaveLength(10);
    expect(repo.recordedResults(rec.sessionId)).toHaveLength(2);
    expect(repo.recordedTurns(rec.sessionId).every((x) => x.dareId !== null)).toBe(true);
  });

  it('expires a room past its lifetime on read', async () => {
    const { repo, code } = await room();
    expect(await act(repo, { code, ownerId: 'o-host', action: { type: 'START' } }, T0 + ROOM_TTL_MS + 1)).toEqual({ ok: false, error: 'expired' });
    expect((await repo.getByCode(code))!.state.status).toBe('expired');
  });
});

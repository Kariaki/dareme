// Test-only helpers for route tests: a shared in-memory repo and a settable caller.
import { MemoryRoomRepo } from './repo';

export const testRoom = {
  repo: new MemoryRoomRepo(),
  ownerId: null as string | null,
  reset() {
    this.repo = new MemoryRoomRepo();
    this.ownerId = null;
  },
};

export const supabaseRepoMock = { roomRepo: () => testRoom.repo };
export const getCallerMock = { getCaller: async () => (testRoom.ownerId ? { ownerId: testRoom.ownerId } : null) };

export const ctx = <P extends Record<string, string>>(params: P) => ({ params: Promise.resolve(params) });
export const post = (url: string, body?: unknown) =>
  new Request(`http://test${url}`, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body), headers: { 'content-type': 'application/json' } });
export const get = (url: string) => new Request(`http://test${url}`);

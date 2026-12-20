# Track 4: Multiplayer Rooms Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Friends create and join rooms by link or code, see a live lobby, play synced turns on their own phones, survive refreshes and phone locks, and finish with group results.

**Architecture:** Each device signs in anonymously with Supabase. Every game action goes to a route handler that identifies the caller's player, runs the shared engine, and saves with compare-and-set on `game_sessions.version`. Phones receive the new state through Supabase Realtime. Presence is a heartbeat; stale players and absent hosts are handled lazily whenever any live client calls in, so no background jobs are needed. Room logic is written against a `RoomRepo` interface, unit-tested with an in-memory repo and run in production on Supabase.

**Tech Stack:** Next.js route handlers, Supabase (anonymous auth, Postgres, Realtime), Zod, Vitest, Playwright (multi-context).

**Spec:** design doc §5.2–5.4, §6, §12; master spec §9 (screens 04–06, 11), §15, §16, §21. Contracts: `00-foundation.md` Global Constraints, Task 2–6 interfaces; `TurnStage` from `02-solo-recap.md` Task 3.

**Owns:** `src/lib/rooms/**`, `src/lib/realtime/**`, `src/lib/auth/**`, `src/app/api/rooms/**`, `src/app/api/results/**`, `src/app/room/**`, `src/components/room/**`, `scripts/load-rooms.ts`, `e2e/rooms.spec.ts`, `docs/DATABASE.md`. Further migrations go in `supabase/migrations/0002_*.sql` and later (never edit `0001`).

## Review Focus
1. Two phones tap "Done" for the same turn at the same moment → one score, the other gets the fresh state. (Task 2 test `concurrent completes score once`.)
2. A player switches to WhatsApp for 90 s during their own dare → no turn lost on return. (Task 3 test `brief absence keeps player connected`.)
3. Host's phone dies mid-game → after 60 s another player becomes host and can skip stalled turns. (Task 3 test `absent host is replaced`.)
4. Someone opens an invite after the game started / room full / room expired → branded message with a way forward. (Task 2 tests `join errors`; Task 5 e2e `join a started room`.)
5. Realtime connection drops silently on a bad network → the phone catches up within 10 s. (Task 4 test `falls back to polling when channel is down`.)

---

### Task 1: Anonymous identity

**Files:** Create `src/lib/auth/ensureSession.ts` (browser), `src/lib/auth/getCaller.ts` (server). Test `src/lib/auth/getCaller.test.ts`.

**Interfaces:**
- `ensureSession(): Promise<string>`: returns `auth.uid()`; calls `supabase.auth.signInAnonymously()` once if there's no session; the session persists in cookies across refresh.
- `getCaller(req: Request): Promise<{ ownerId: string } | null>`: from the request cookies via `createServerClient()`; null → route returns 401.

- [ ] **Step 1: Failing test:** `getCaller returns null without a session` (Supabase mocked). **Step 2:** Run → FAIL. **Step 3:** Implement. Enable "Anonymous sign-ins" in the Supabase dashboard and raise its per-IP rate limit (shared mobile IPs); note both in `docs/DATABASE.md`. **Step 4:** Run → PASS. Commit `feat(rooms): anonymous device identity`.

### Task 2: Room service with compare-and-set

**Files:** Create `src/lib/rooms/repo.ts` (interface + `MemoryRoomRepo`), `src/lib/rooms/supabaseRepo.ts`, `src/lib/rooms/service.ts`, `src/lib/rooms/code.ts`. Test `src/lib/rooms/service.test.ts`, `code.test.ts`.

**Interfaces:**
```ts
export interface RoomRecord { roomId: string; code: string; name: string; mode: Mode; expiresAt: number; sessionId: string; state: GameState; version: number; }
export interface RoomRepo {
  insertRoom(r: Omit<RoomRecord, 'roomId' | 'sessionId' | 'version'>, host: { ownerId: string }): Promise<RoomRecord | 'code_taken'>;
  getByCode(code: string): Promise<RoomRecord | null>;
  findPlayerId(roomId: string, ownerId: string): Promise<string | null>;
  insertPlayer(roomId: string, ownerId: string, nickname: string, avatar: AvatarId): Promise<string>; // returns player id
  saveState(sessionId: string, state: GameState, expectedVersion: number): Promise<{ ok: true; version: number } | { ok: false; reason: 'conflict' }>;
  touch(roomId: string, playerId: string, now: number): Promise<void>;
  lastSeen(roomId: string): Promise<Record<string, number>>;
  recordTurnsAndResults(sessionId: string, state: GameState): Promise<void>; // idempotent upserts
}
export type RoomError = 'not_found' | 'expired' | 'room_full' | 'in_progress' | 'bad_nickname' | 'unauthorised' | EngineError;
```
- `generateCode(random: () => number): string`: 6 chars from `CODE_ALPHABET`.
- `createRoom(repo, input: { ownerId; name; config: GameConfig; nickname; avatar }, now): Promise<{ code: string; playerId: string }>`: retries up to 5 times on `code_taken`; room name sanitised like nicknames (max 30); `config.mode` must not be `solo`.
- `joinRoom(repo, input: { code; ownerId; nickname; avatar }, now): Promise<{ playerId: string } | { error: RoomError }>`: an owner who already has a player in the room just reconnects (allowed in any status except `expired`); a new player only while `waiting`, otherwise `in_progress`.
- `act(repo, input: { code; ownerId; action: { type: Exclude<Action['type'], 'JOIN' | 'EXPIRE' | 'SET_CONNECTED'>; turnId?: string; to?: string } }, now): Promise<{ ok: true; state: GameState; version: number } | { ok: false; error: RoomError }>`: the server sets `by` from the caller's player id (client-sent `by` is ignored); on `conflict` it reloads and re-applies, up to 3 tries; after success it calls `recordTurnsAndResults`.
- Expiry: any `getByCode` hit past `expiresAt` applies `EXPIRE` before returning.

- [ ] **Step 1: Failing tests (MemoryRoomRepo):** `creates room with unique code` (forced collision retried); `join errors` (unknown code → `not_found`; expired → `expired`; 11th player → `room_full`; new player after start → `in_progress`; returning owner after start → ok); `server sets by from caller` (action claiming another player's id still acts as the caller); `concurrent completes score once` (two `act` COMPLETE calls with the same turnId via `Promise.all` → one ok, other `stale_turn`, score counted once); `records turns and results on completion`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `MemoryRoomRepo` (version check inside a synchronous section) and `service.ts`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Implement `SupabaseRoomRepo` with the admin client. `saveState` = `update game_sessions set state=$1, version=version+1, status=$2, updated_at=now() where id=$3 and version=$4 returning version`; zero rows → conflict. Commit `feat(rooms): room service with compare-and-set`.

### Task 3: Presence, grace period, host transfer

**Files:** Create `src/lib/rooms/presence.ts`. Test `src/lib/rooms/presence.test.ts`.

**Interfaces:**
- `reconcilePresence(state: GameState, lastSeen: Record<string, number>, now: number): Action[]`: returns `SET_CONNECTED false` for players unseen for `GRACE_MS`, `SET_CONNECTED true` for those seen again, and `TRANSFER_HOST` to the earliest-joined connected player when the host has been unseen for `HOST_ABSENT_MS` (only once someone else is connected).
- `heartbeat(repo, { code, ownerId }, now)`: `touch`, then applies `reconcilePresence` actions through the same compare-and-set path.
- `isStalled(state: GameState, dares: Dare[], now: number): boolean`: current turn idle longer than the dare's `durationSec` (timer on) or `IDLE_SKIP_MS` (timer off), measured from `revealedAt` or, for `awaiting_player`, from `state.updatedAt`.

- [ ] **Step 1: Failing tests:** `brief absence keeps player connected` (unseen 90 s → no action); `marks disconnected after grace` (121 s); `absent host is replaced` (host unseen 61 s, another connected → TRANSFER_HOST to lowest joinOrder connected); `no transfer when nobody else is connected`; `isStalled` boundaries for timer on/off.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Commit `feat(rooms): presence and host recovery`.

### Task 4: API routes and the live room hook

**Files:** Create `src/app/api/rooms/route.ts` (POST create), `src/app/api/rooms/[code]/route.ts` (GET), `src/app/api/rooms/[code]/join/route.ts`, `src/app/api/rooms/[code]/action/route.ts`, `src/app/api/rooms/[code]/heartbeat/route.ts`, `src/app/api/results/[sessionId]/route.ts`, `src/lib/realtime/useRoom.ts`. Test `src/lib/realtime/useRoom.test.ts`, route tests beside each route.

**Interfaces:**
- All routes: `getCaller` → 401 if none; Zod bodies; `RoomError` → HTTP 404 (`not_found`), 410 (`expired`), 409 (`room_full`, `in_progress`, `stale_turn`, `invalid_transition`), 403 (`not_host`, `not_your_turn`, `unauthorised`), 400 otherwise; body `{ error }`.
- `GET /api/rooms/[code]` → `{ state, version, meId, name, code }` for members only (non-member → 403 with `{ error: 'unauthorised', canJoin: boolean }`).
- `GET /api/results/[sessionId]` → `ResultsBundle` (from `00-foundation` Task 4) for members, built from `computeAllResults(state)`, `meId` = caller's player.
- `useRoom(code: string): { status: 'loading' | 'ready' | 'error'; error?: RoomError; state?: GameState; meId?: string; act(type, opts?): Promise<void>; pending: boolean; stalled: boolean }`: initial GET; subscribes to `postgres_changes` UPDATE on `game_sessions` filtered by the session id and applies a newer `version` only; heartbeat every 20 s and on `visibilitychange` to visible (then refetches); if the channel isn't `SUBSCRIBED`, polls GET every 10 s; `act` posts and applies the returned state immediately; on 409 `stale_turn` refetches silently.

- [ ] **Step 1: Failing tests:** route tests for status-code mapping and 401 without session; `useRoom ignores older versions`; `falls back to polling when channel is down` (fake timers: channel status `CHANNEL_ERROR` → GET called again at 10 s); `refetches when tab becomes visible`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Commit `feat(rooms): API routes and live room hook`.

### Task 5: Room screens + multi-browser e2e

**Files:** Create `src/app/room/create/page.tsx`, `src/app/room/join/page.tsx`, `src/app/room/[code]/page.tsx` (lobby), `src/app/room/[code]/game/page.tsx`, `src/components/room/{Lobby,PlayerGrid,InvitePanel,RoomError,HostBadge}.tsx`, `e2e/rooms.spec.ts`, `scripts/load-rooms.ts`, `docs/DATABASE.md`.

**Interfaces:**
- Consumes: `TurnStage` (`02` Task 3), `inviteMessage`, `whatsappUrl`, `copyText` (`03` Task 3; if not merged yet, stub locally under `src/components/room/` and swap at integration), `AvatarPicker`, `NicknameField`, `track`.
- Create: room name (default "Detty Crew"), mode from `?mode=` (friends/couples/family), rounds 5/10/20 (default 5), difficulty (default Spicy), timer (default off), nickname, avatar → POST → `/room/{code}`. Fires `room_created`.
- Join: `/room/join` accepts a code (auto-uppercase, 6 chars); opening `/room/{code}` as a non-member with `canJoin` shows nickname + avatar and joins in place. Fires `room_joined`.
- Lobby: room name, code with copy, host badge, live player grid with connection dots, count "x/10" (couples "x/2"), settings summary, **Invite on WhatsApp** (`whatsappUrl(inviteMessage({ code, url: siteUrl('/room/' + code) }))`, fires `invite_clicked`), Copy link, **Start game** (host only, enabled at ≥ 2, couples exactly 2), Leave. When status becomes `in_progress`, everyone moves to `/room/{code}/game`.
- Game: `<TurnStage state meId dares={DARES} onAction={act} onHostSkip pending stalled />`; host sees "Skip turn" when `stalled`. On `completed` → `GameOver` → `/results/{sessionId}`.
- `RoomError` screens for `not_found`, `expired`, `room_full`, `in_progress`, offline: each with a plain sentence and a button (Create a room / Play solo / Try again).

- [ ] **Step 1: e2e tests (3 browser contexts, mobile viewport):** `host creates, two join, everyone sees the lobby update`; `play a 5-round game to results` (each context acts only on its own turn; final scores match on all three); `refresh mid-turn resumes`; `host skips a stalled player` (one context goes idle; host skips after the idle window, with the clock shortened via a test-only env `NEXT_PUBLIC_IDLE_SKIP_MS=3000`); `join a started room` (fourth context → in-progress message).
- [ ] **Step 2:** Run against a dev Supabase project (or `supabase start` locally) → FAIL. **Step 3:** Implement screens. **Step 4:** Run `npx playwright test e2e/rooms.spec.ts` → PASS.
- [ ] **Step 5:** `scripts/load-rooms.ts`: N rooms × 5 simulated players (separate anonymous sessions) play a 5-round game through the API; prints p50/p95 action latency and any errors. Run with N=30 against the dev project; record results in `docs/DATABASE.md` along with the schema, RLS rules, retention, and upgrade steps (Supabase Pro, Vercel Pro).
- [ ] **Step 6:** Commit `feat(rooms): lobby, live game screens, e2e and load check`.

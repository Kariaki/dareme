# DARE ME! database and multiplayer backend

Supabase (Postgres, anonymous auth, Realtime) behind Next.js route handlers. Solo play never touches the database (only analytics and challenge links do).

## How a room works

1. **Identity.** Each phone signs in with Supabase **anonymous auth** the first time it creates or joins a room (`src/lib/auth/ensureSession.ts`). The session lives in cookies, so a refresh or a WhatsApp detour keeps the same `auth.uid()`. Route handlers read it with `getCaller()` (`src/lib/auth/getCaller.ts`): cookies from browsers, or `Authorization: Bearer <access token>` from scripts. Tokens are verified locally against the project's JWKS (asymmetric signing keys), so a request costs no call to the auth server.
2. **One authoritative state.** The live game is `game_sessions.state` (the engine's `GameState` JSON) plus `game_sessions.version`. Every action is `load → applyAction (pure engine) → UPDATE … WHERE id = $id AND version = $expected`. Zero rows updated means someone else moved first: the server reloads and re-applies (up to 3 tries), so two phones tapping **Done** for the same turn score once and the loser gets `409 stale_turn` (the phone refetches silently).
3. **Who may act.** Only the `ClientActionType` actions (`LEAVE START REVEAL ACCEPT COMPLETE SKIP TIME_UP HOST_SKIP`) are accepted from a request body, and the server sets `by` from the caller's own player row. `JOIN`, `SET_CONNECTED`, `TRANSFER_HOST` and `EXPIRE` only happen inside the server (join route, presence rules, expiry).
4. **Live updates.** Phones subscribe to Realtime `postgres_changes` (UPDATE) on their own `game_sessions` row and apply only newer versions. Each time the channel becomes `SUBSCRIBED` the phone refetches once (catching changes made while it connected). If the channel isn't `SUBSCRIBED`, the phone polls `GET /api/rooms/{code}` every 10 s. A 5xx/401 hiccup mid-game keeps the room on screen and retries; only 403/404/410 replace it with an error screen. A heartbeat every 20 s (and whenever the tab comes back to the front) also returns the latest state.
5. **Presence without background jobs.** A heartbeat writes `players.last_seen_at`; then the server applies the rules lazily for the whole room: unseen > 2 min → `connected = false` (never skips a turn by itself); seen again → connected; host unseen > 60 s → host passes to the earliest-joined player who is present (not while the host is on their own revealed/accepted dare within the 2-min grace). Presence writes keep `state.updatedAt`, so they never reset the stalled-turn clock; an unrevealed turn counts from when it began. Stalled turns (dare timer, or 90 s idle with no timer) show the host a **Skip turn** button, which records `timed_out` with 0 points.
6. **Expiry.** Rooms expire 24 h after creation. Any read past `expires_at` applies `EXPIRE` first, so expired rooms answer `410`.
7. **Permanent record.** When a game completes, `turns` (one row per resolved turn; `dare_id` is null for a turn skipped before its dare was revealed) and `results` (persona + stats per player) are upserted idempotently. Challenge pages read `results` on the server.

Code: `src/lib/rooms/` (`service.ts`, `presence.ts`, `stall.ts`, `repo.ts` = interface + in-memory repo for tests, `supabaseRepo.ts` = production), `src/app/api/rooms/**`, `src/app/api/results/[sessionId]`, `src/lib/realtime/useRoom.ts`.

## API

| Route | Body | Success | Notes |
|---|---|---|---|
| `POST /api/rooms` | `{ name?, config: { mode, difficulty, rounds, timer }, nickname, avatar }` | `201 { code, playerId }` | mode ≠ solo; name sanitised, max 30, default "Detty Crew" |
| `GET /api/rooms/{code}` | | `{ state, version, meId, name, code, now }` | non-member → `403 { error: 'unauthorised', canJoin, reason?, name, mode, playerCount }` |
| `POST /api/rooms/{code}/join` | `{ nickname, avatar }` | `{ playerId }` | returning device reconnects in any status except expired |
| `POST /api/rooms/{code}/action` | `{ type, turnId? }` | `{ state, version, now }` | `by` comes from the caller, never the body |
| `POST /api/rooms/{code}/heartbeat` | | `{ state, version, now }` | presence + host transfer |
| `GET /api/results/{sessionId}` | | `ResultsBundle` | members only, after completion |

Errors are `{ error }` with: `401` no session; `404 not_found`; `410 expired`; `409 room_full | in_progress | stale_turn | invalid_transition | not_waiting`; `403 not_host | not_your_turn | unauthorised`; `400` anything else. `now` is server time, so phones compute "stalled" on the server's clock.

## Schema

Migrations in `supabase/migrations/`:

- `20261220000001_init.sql` (foundation, frozen): tables `rooms`, `players`, `game_sessions` (`state jsonb`, `version int`), `turns`, `results`, `shared_challenges`, `events`; RLS; Realtime publication.
- `20261220120000_presence_off_realtime.sql` (track 4): removes `players` from the `supabase_realtime` publication so heartbeats (`last_seen_at` every ~20 s per phone) aren't broadcast to every member (review note M-6). The roster reaches phones inside `game_sessions.state`. Adds index `rooms (status, expires_at)` for expiry and clean-up.

Key constraints: room code `^[A-HJ-NP-Z2-9]{6}$` unique; `players (room_id, owner_id)` unique (one player per device per room); `game_sessions.room_id` unique; `turns (game_session_id, round, player_id)` unique; `results (game_session_id, player_id)` unique.

`rooms.status` and `rooms.host_player_id` mirror the state after each save (for dashboards and clean-up); the authority is always `game_sessions.state`.

## Row-level security

- Browsers use the anon key under RLS. `is_room_member(room)` (SECURITY DEFINER) checks for a `players` row with `owner_id = auth.uid()`.
- `rooms`, `players`, `game_sessions`: `select` for members of that room only. Realtime respects the same policy.
- `turns`, `results`, `shared_challenges`, `events`: no client policies (server only; challenge pages fetch one row by id with the admin client).
- Clients never write: `insert/update/delete` revoked from `anon` and `authenticated`. All writes go through route handlers with the service-role key, which never leaves the server.

## Supabase project settings (hosted)

1. **Authentication → Providers / Sign In:** enable **Anonymous sign-ins**.
2. **Authentication → Rate limits:** raise **anonymous sign-ins per hour per IP** well above the default 30. Phones on Nigerian mobile networks share carrier IPs (CGNAT), so one party can look like one IP. Start at **2,000/hour** and watch the auth logs.
3. **JWT signing keys:** keep the project on **asymmetric signing keys** (the default for new projects). Then `getCaller` verifies tokens locally; on a legacy HS256 secret every request would call the auth server.
4. **Database → Replication:** `game_sessions` must be in the `supabase_realtime` publication (the init migration adds it; the track 4 migration removes `players`).
5. Apply migrations: `supabase link --project-ref <ref>` then `supabase db push`.
6. Vercel env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ROOMS_ENABLED` (`false` = solo-only launch).

Local: `supabase/config.toml` sets `enable_anonymous_sign_ins = true` and `anonymous_users = 2000`. After changing it run `supabase stop && supabase start`.

## Retention

- Rooms are playable for 24 h; after that they answer `410` and nothing reads them except clean-up.
- Recommended clean-up (daily, Supabase **Database → Cron**, `pg_cron`): delete rooms 7 days after expiry. Cascades remove `players`, `game_sessions`, `turns`, `results`.
  ```sql
  select cron.schedule('dareme-rooms-cleanup', '17 3 * * *',
    $$ delete from rooms where expires_at < now() - interval '7 days' $$);
  select cron.schedule('dareme-challenges-cleanup', '27 3 * * *',
    $$ delete from shared_challenges where expires_at < now() $$);
  ```
  Results that back a live challenge link are copied into `shared_challenges` when the link is made, so deleting old rooms doesn't break challenge pages.
- Anonymous auth users pile up (one per phone). Remove ones older than 30 days with no rooms, monthly, from the dashboard or `auth.users` with the service role.
- `events` holds no names or IPs; keep 90 days (`delete from events where created_at < now() - interval '90 days'`).

## Load check

`scripts/load-rooms.ts`: N rooms × 5 players (each its own anonymous session) play a 5-round game through the HTTP API, **all rooms at once, with no think time**. That is far harder than real parties, where phones wait seconds between taps. Every COMPLETE is sent twice at the same instant (a double tap) to check compare-and-set; the script checks that exactly one wins and that every final score equals the points of completed turns.

```bash
npx next build && npx next start -p 3200   # in another terminal
node --env-file=.env.local node_modules/.bin/tsx scripts/load-rooms.ts 30 http://localhost:3200
```

**20 Dec 2026, local Supabase (Docker on a Mac), `next start`, N = 30 (150 players, 3,150 requests in 10.2 s, about 307 requests/s):**

| kind | count | errors | p50 ms | p95 ms | max ms |
|---|---|---|---|---|---|
| create | 30 | 0 | 276 | 324 | 324 |
| join | 120 | 0 | 120 | 172 | 185 |
| action | 1,804 | 0 | 91 | 159 | 301 |
| double_tap | 236 | 0 | 105 | 177 | 274 |
| get | 660 | 0 | 52 | 91 | 254 |
| heartbeat | 270 | 0 | 86 | 148 | 279 |
| results | 30 | 0 | 40 | 69 | 78 |

30/30 rooms completed; 510 double taps correctly rejected as `stale_turn`; no score mismatches.

Found and fixed during the check: verifying each bearer token with `auth.getUser()` made the auth server open a DB connection per request, and under load it ran out of sockets (`cannot assign requested address`), giving 401s and failed sign-ins. Verifying locally with `getClaims()` (JWKS) fixed it.

Not measured locally: hosted network latency (add roughly one round trip from Vercel to the Supabase region per DB call; an action is 3–4 calls), Realtime fan-out at scale, and connection limits on the free tier. Re-run the script against the hosted project before launch (raise its anonymous rate limit first; N × 5 sign-ins come from one IP).

## When to upgrade

Each action does about 3–4 PostgREST calls (load room, find caller's player, save, mirror room status) plus one Realtime broadcast per member. Plan limits and prices below are from memory at the time of writing: confirm them on supabase.com/pricing and vercel.com/pricing before buying.

- **Supabase Pro** (USD 25/month): do it before launch if the free project is in use. Free tier limits that bite first: 200 concurrent Realtime connections (one per phone in a room), 2 M Realtime messages/month, 500 MB database, projects pausing after a week idle. Pro gives 500 concurrent connections (more with the compute add-on), 5 M messages, no pausing, daily backups. Bump **compute** (Small → Medium) if database CPU stays above ~70 % in the dashboard.
- **Vercel Pro** (USD 20/user/month): needed for commercial use and for higher function concurrency and duration. Route handlers here are short (well under 1 s), so the Hobby limits are mainly a licensing issue; move to Pro before launch.
- Signals to watch on launch night: Supabase **Realtime → concurrent connections**, **Auth → logs** (rate-limit 429s on anonymous sign-ins), **Database → CPU / connections**, Vercel **Functions → errors / p95**. If rooms struggle, set `NEXT_PUBLIC_ROOMS_ENABLED=false` and redeploy: solo keeps working with no database.

## Tests

- Unit: `npm test` (service, presence, routes, `useRoom`, load-script stats).
- Supabase integration (local): `SUPABASE_IT=1 node --env-file=.env.local node_modules/.bin/vitest run src/lib/rooms/supabaseRepo.int.test.ts`.
- RLS smoke test: `npm run db:test`.
- Multi-phone e2e (needs local Supabase + `.env.local`; starts its own dev server on port 3100 with a 3 s idle-skip window): `npx playwright test -c e2e/rooms.config.ts`.

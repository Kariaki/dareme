# DARE ME! — MVP design (launch by 23 Dec 2026)

Source of truth for product, tone and visuals: `DARE_ME_Claude_Code_Master_Prompt.docx` (the "master spec"). This document records what we decided on top of it for the four-day build, and overrides it where they differ.

## 1. Intent

A browser party game for Detty December. Players do funny dares, the app records their choices, and at the end it reveals a holiday persona as a Wrapped-style story and a poster-like share card made for WhatsApp Status. Dares get people playing, the reveal is the reward, and WhatsApp spreads it.

**Why now:** the season peaks from Boxing Day to New Year's Eve. The product must be live by **23 December** to catch it.

**Success:** people post their persona cards to WhatsApp Status, and friends open challenge links and play.

## 2. Goals, non-goals, anti-goals

**Goals (this release)**
- Solo play from landing page to share card, with no sign-up.
- Live multiplayer rooms, 2–10 players each on their own phone: create, join by link or code, lobby, synced turns, reconnect, host controls.
- Couples and family modes (dare filtering; same game flow).
- Deterministic persona engine, 8 personas.
- Wrapped recap story, 5–7 slides, with real stats only.
- PNG share cards (1080×1920 primary, 1080×1350 secondary), native share where supported, save-image fallback, WhatsApp invite and challenge links.
- About 120 original dares.

**Non-goals (this release)**
- Final artwork. Visuals for now are "plain but on-brand": the palette, the fonts, simple CSS/SVG shapes, and icons or emoji as stand-ins. Real AI-generated portraits from the user's designer get dropped in afterwards (see §8).
- Pass-the-phone mode, accounts, payments, ads, native apps, AI at runtime, server-side selfie storage, translations, sound design beyond a mute toggle.

**Anti-goals (a failure even if it "works")**
- Any dare that is dangerous, sexual, involves alcohol, costs money, needs strangers, or humiliates someone. Skipping is always free and never shamed.
- Made-up statistics or verification claims ("we checked you did it").
- Anything sent or posted automatically on the player's behalf.
- Sharing that silently fails on an average Android phone.
- A slow first load on a mid-range Android device over 3G.

## 3. Constraints

- Live by 23 Dec. Built in parallel by several agents over four days (20–23 Dec).
- Build and test on the free tiers of Supabase and Vercel. **The user will pay to upgrade** (Supabase Pro, Vercel Pro) for launch or as soon as traffic needs it, so the design doesn't contort itself to fit free-tier limits. Before launch, run a simple load check (about 30 simulated rooms) and write the upgrade steps into the README.
- **Domain:** `dareme.app` (not bought yet). Test on the `*.vercel.app` address. Every absolute URL (cards, invites, challenge links, link previews) comes from one setting, `NEXT_PUBLIC_SITE_URL`, so the switch is a config change. **The domain must be live before public launch**, because cards posted to Status can't be updated afterwards.
- Mobile-first (390×844), and must work at a 320px width.
- The user provides a Supabase project and a Vercel account by the end of day 1.

## 4. Approaches considered

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | **Shared foundation first** (one agent, ~3h: project, types, state machine, dare format, DB schema), **then 4 parallel tracks** | Short serial start; afterwards agents work without colliding | **Chosen** |
| B | Solo end to end first, then multiplayer | Safest, but mostly serial; likely misses the 23rd | Rejected |
| C | All agents start at once, no shared foundation | Conflicting data shapes; the merge costs a day | Rejected |

Scope options considered earlier: solo + pass-the-phone (static, cheapest), **solo + live rooms (chosen by the user)**, solo only.

## 5. Architecture

**Stack:** Next.js (App Router) + TypeScript + Tailwind (custom tokens) + Motion for React + Supabase (Postgres, anonymous auth, Realtime) + Zod + Vitest (+ Playwright for the critical flows) + Vercel.

### 5.1 One game engine for both modes
All rules live in a pure TypeScript module, `src/engine/`, with no React, no I/O and no `Date.now()` or `Math.random()` inside it:

- `createGame(config, players, seed) → GameState`
- `applyAction(state, action, now) → { ok: true, state } | { ok: false, error }`
- `computeResult(state, playerId) → PlayerResult` (stats + persona)

Dare picking uses a seeded random generator stored in the state, so the same seed and actions always give the same game. **Solo** runs the engine in the browser and saves state to `localStorage` (works offline after load, survives refresh). **Multiplayer** runs the same engine on the server.

### 5.2 State machines (only these transitions are legal; the engine rejects anything else)
- **Room:** `waiting → starting → in_progress → completed`; `waiting|in_progress → expired`.
- **Turn:** `awaiting_player → revealed → accepted → completed | skipped`; `revealed|accepted → timed_out` (timer expiry or a host skip of a stalled turn). `revealed → skipped` is allowed directly.

### 5.3 Multiplayer authority
- Each device signs in with **Supabase anonymous auth**, giving it a stable user id (`auth.uid()`) kept across refresh. A player row is owned by that id. The room code alone never grants host powers.
- Every game action goes through a **Next.js route handler** that: checks the caller owns the acting player (or is host for host actions) → loads `game_sessions.state` and `version` → runs `applyAction` → writes back with `WHERE version = :expected` (compare-and-set). A losing concurrent write gets a conflict and the client refetches. This stops double scoring and duplicate "Done" taps.
- The server uses the Supabase service-role key only on the server. Browsers use the anon key under row-level security: members of a room can read that room's rows and nothing else.
- Phones get updates by subscribing to Realtime changes on their room's `game_sessions` and `players` rows.
- **Stalled turns:** after the dare timer, or 90s with no action if there's no timer, the host sees "Skip turn"; it records `timed_out` with 0 points.
- **Departures:** phones drop the live connection whenever the tab goes to the background (for example during a WhatsApp dare), so a dropped connection alone never costs a turn. A player is only marked `disconnected` after a **2-minute grace period**, and even then their turn is only passed over when the host taps "Skip turn". A returning player picks up where they were. If the host leaves for more than 60s, host passes to the earliest-joined connected player.
- **Room lifetime:** rooms expire 24h after creation; codes are 6 characters from an unambiguous alphabet (no 0/O/1/I).

### 5.4 Data (Supabase/Postgres)
Follows the master spec's entities, with one deliberate change: the authoritative live game is a single `state jsonb` + `version int` on `game_sessions`, which makes the compare-and-set update atomic and simple. `turns` and `results` rows are also written as a permanent record and for the challenge pages.

Tables: `rooms`, `players`, `game_sessions` (with `state`, `version`), `turns`, `results`, `shared_challenges`, `events` (analytics). Dares ship as typed data in the codebase (`src/content/dares.ts`, validated by Zod at build/test time), not in the DB, for this release.

### 5.5 Analytics
Insert into the `events` table: event name, anonymous session id, room/session id, timestamp, small props. No names, no IP storage. The event list is in master spec §20.

## 6. Game rules

- **Points:** Chill 50, Spicy 75, Chaos 100. Skip or time-out 0. No deductions.
- **Room difficulty** sets the pool: Chill = chill dares only; Spicy = chill + spicy; Chaos = all three, weighted towards chaos (target shares 1/6 chill, 2/6 spicy, 3/6 chaos, whatever the deck's mix).
- **Where each mode runs:** **Friends** = rooms only (2–10 players). **Solo** = one phone. **Couples** = a room capped at exactly 2 players, each on their own phone. **Family** = either a room or solo.
- **Mode** filters by the dare's `modes` tag: family uses only the family-safe pool; couples uses couples + general dares fit for two.
- **Rounds:** 5, 10 or 20. Solo = that many dares. Multiplayer = each connected player gets one turn per round.
- **No repeated dare** within a game. 10 players × 20 rounds can exceed a filtered pool, so once the eligible pool is used up, repeats are allowed, but never the same dare twice for one player.
- **Streak** = consecutive completed dares for a player; skips reset it.
- **Optional timer:** off by default; when on, uses the dare's `duration`.
- Completion is self-reported. The UI never claims to verify anything.

## 7. Persona engine (starting rules; track 1 tunes them with tests)

Inputs per player: dares presented, accepted, completed, skipped, accepted-but-not-completed, completed by category and difficulty, longest streak, points, multiplayer rank. Uses **rates**, so a 5-dare game and a 20-dare game compare fairly.

- Fewer than **5** resolved dares → "Warming Up" (incomplete) card that invites a full game.
- Otherwise check in this fixed priority order; the first match wins (that is also the tie-break):
  1. **Fearless Legend:** completed every dare, at least 5, no skips or time-outs.
  2. **Professional Chicken:** completion rate below 30%.
  3. **Minister of Excuses:** skip rate at least 40%, or at least 20% of resolved dares accepted-but-not-completed (a rate, so game length doesn't matter; changed from "at least 2" after the Track 1 review).
  4. **Christmas Menace:** at least 50% of completed dares were Chaos, or Spicy + Chaos at least 70% with mischief among them.
  5. **Main Character of the Season:** performance + creativity at least 45% of completed.
  6. **Group Chat Villain:** mischief + friendship at least 45% of completed.
  7. **Santa's Favourite:** kindness + festive + family at least 45% of completed.
  8. **Detty December Champion:** default for everyone else (completion at least 30%).
- Each persona has: id, title, one-liner (from master spec §11), a description template filled with real stats, a "headline stat" choice, and a colour/motif set.
- Pink for Main Character: add a token `#FF6FB5` (my call; master palette has no pink).

## 8. Visuals for this release

- Brand tokens from master spec §7 (palette, Satoshi Black via Fontshare for headlines, Inter for UI) set up in Tailwind from day 1, so the later art pass changes styling rather than structure.
- Photo slots are a single `<PersonaFigure>` / `<HeroPhoto>` component that shows a coloured block with an icon/emoji now and the treated portrait later. Halftone/B&W/torn-edge treatment is done in code when images arrive.
- Image brief for the designer: 12 AI-generated portraits (8 personas, 3 hero/dare, 1 group), invented faces only, transparent PNG ≥1500px tall, due end of day 2.

## 9. Sharing

- **Card export:** client-side. A hidden 1080×1920 (or 1080×1350) DOM card is rendered to PNG in the browser after fonts and images load, so selfies never leave the phone. Preview and export use the same component.
- **Native share:** `navigator.canShare({ files })` → `navigator.share` with the PNG. Otherwise: save image + share the challenge link via `https://wa.me/?text=…`, with a short note on how to post to Status by hand.
- **Room invite:** `wa.me` link with the master spec §13A message, the room URL and code.
- **Challenge link:** created only when the player taps share and agrees to a public link. It stores nickname, persona, score, dares completed/total and game settings in `shared_challenges` (30-day expiry). `/challenge/[id]` shows these and a "Beat this score" button that starts a solo game with the same round count and difficulty.
- Share-intent events are logged as intent only, never as "delivered".

## 10. Routes

As in master spec §8: `/`, `/play`, `/play/solo`, `/room/create`, `/room/join`, `/room/[code]`, `/room/[code]/game`, `/game/[sessionId]` (solo), `/results/[sessionId]`, `/results/[sessionId]/share`, `/challenge/[challengeId]`, `/how-to-play`, `/privacy`.

## 11. Build tracks and schedule

**Foundation (me, day 1, first ~3h):** Next.js project + Tailwind tokens; `src/engine/types.ts` and Zod schemas (Dare, GameConfig, GameState, Action, PlayerResult, Persona); state machine skeleton with tests; dare data format with 10 sample dares; Supabase SQL migration + RLS; env and CLAUDE.md. Every track builds against these and may not change them without telling me.

Then four agents in separate git worktrees:

| Track | Owns | Done when |
|---|---|---|
| 1. Engine + content | `src/engine/**`, `src/content/**` | ~120 dares pass validation; engine and persona tests green, including simulated games |
| 2. Solo flow + recap | `app/(solo)/**`, `src/components/game/**`, `src/components/recap/**` | A full solo game plays to the persona reveal, survives refresh and offline |
| 3. Results + sharing | `src/components/cards/**`, `src/lib/share/**`, `app/challenge/**`, `app/results/**` | 8 distinct card layouts export as PNG; share, save and challenge links work on Android Chrome and iOS Safari |
| 4. Multiplayer | `supabase/**`, `app/api/**`, `app/room/**`, `src/lib/realtime/**` | Two-plus browsers can create, join, play and finish a room, with reconnect and host skip |

**Schedule**
- **20 Dec:** foundation; tracks start.
- **21 Dec:** tracks 1–3 mostly done; track 4 lobby and turns working. **The full dare list is exported to a readable review sheet** (`docs/DARES_REVIEW.md`, grouped by mode and difficulty). User tests on phone in the evening and starts the dare review.
- **22 Dec:** user finishes the dare review; edits are applied. Nothing launches until the user approves the list.
- **22 Dec:** merge; **solo + sharing shippable on its own by end of day** (safety net); multiplayer integration; images arrive and get dropped in.
- **23 Dec:** QA on real phones and slow network, fixes, production deploy, launch.

If multiplayer is not solid by the morning of the 23rd, launch solo and sharing, and turn on rooms when ready.

## 12. Calls made after the builder check (marked as the designer's calls)

- **Solo never needs the backend to play.** No sign-in on solo. The only server calls are creating a challenge link and analytics, sent in a batch at the end of a game. This keeps free-tier connections and sign-in limits for rooms.
- **No selfies in this release.** Setup offers abstract avatars only, and cards use the persona figure. This saves time on the sharing track and avoids any photo-privacy questions. It could come back after launch.
- **Desktop:** a centred phone-width game column, with brand artwork filling the sides on wide screens. Full editorial desktop layouts come after launch.
- **Lost connections:** a 2-minute grace period, and only the host skips a missing player (§5.3).

## 13. Left to the builder
- Exact component structure inside each track, animation details, wording of microcopy (tone per master spec), the PNG export library, and the precise dare texts (within master spec §14 rules).
- The persona thresholds may be tuned, provided the priority order and determinism hold and the tests document the final numbers.

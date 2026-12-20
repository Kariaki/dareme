# DARE ME! — The Holiday Dare Machine

@AGENTS.md

Browser party game for Detty December: play dares → Wrapped-style recap → persona card shared on WhatsApp. Launch target **23 Dec 2026**.

- **Design (binding):** `docs/superpowers/specs/2026-12-20-dareme-mvp-design.md`
- **Plans:** `docs/superpowers/plans/2026-12-20-0*.md` (00 foundation, 01–04 parallel tracks, 05 launch)
- **Master spec (tone, visuals):** `DARE_ME_Claude_Code_Master_Prompt.docx` (kept outside the repo by the user)

## Before every commit
`npm run typecheck && npm test` must pass. Next.js here is v16: read `node_modules/next/dist/docs/` before using an API you are unsure of.

## Global constraints
- Points: chill 50, spicy 75, chaos 100. Skip / time-out 0. No deductions.
- Rounds 5, 10, 20. Room players 2–10 (couples exactly 2). Full persona needs ≥ 5 resolved dares.
- Room code 6 chars from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Room expiry 24h; challenge expiry 30 days. Disconnect grace 2 min. Host-skip after dare timer or 90 s idle. Host transfer after host absent 60 s.
- Nickname: trimmed, 1–20 chars, control/zero-width chars stripped; never rendered as HTML.
- Palette: ink #0B0B0B, cream #F9F5E6, cherry #FF3B3B, pine #0E6B4D, yellow #FFC700, violet #7A5AFB, whatsapp #25D366, pink #FF6FB5 (Tailwind: `bg-ink`, `text-cream`, …).
- Fonts: `font-display` = Satoshi (local, `src/fonts`, ITF FFL), `font-sans` = Inter.
- Absolute URLs only via `siteUrl()` (`NEXT_PUBLIC_SITE_URL`).
- `src/engine/**` is pure: no React/Next/Supabase imports, no `Date.now()` / `Math.random()`. Time is passed in; randomness comes from the state seed.
- Only `ClientActionType` actions may come from a request body; the server sets `by` from the caller. `JOIN`, `SET_CONNECTED`, `TRANSFER_HOST`, `EXPIRE` are server-internal.
- `shared_challenges` has no client read policy: challenge pages fetch one row by id on the server with the admin client.
- `turns.dare_id` is null for turns skipped before a dare was revealed.
- Never auto-send or auto-post; never claim to verify a dare; skips are never shamed.
- Placeholder visuals for now (palette, shapes, lucide icons, emoji). Photos only through `<PhotoSlot>`.
- Touch targets ≥ 44px; honour `prefers-reduced-motion`.
- All npm dependencies are installed in the foundation. Tracks should not add packages without telling the lead (avoids lockfile conflicts).

## Track ownership (each track edits only its paths)
| Track | Branch | Owns |
|---|---|---|
| 1 Engine + content | `track/engine` | `src/engine/select.ts`, `persona.ts`, `stats.ts`, `describe.ts`, `src/content/dares.ts`, `scripts/export-dares-review.ts`, `docs/DARES_REVIEW.md`, `docs/GAME_LOGIC.md` |
| 2 Solo + recap | `track/solo` | `src/app/page.tsx`, `src/app/play/**`, `src/app/game/**`, `src/app/results/[sessionId]/page.tsx`, `src/app/how-to-play/**`, `src/app/privacy/**`, `src/components/game/**`, `src/components/recap/**`, `src/lib/solo/**`, `e2e/solo.spec.ts`, `playwright.config.ts` |
| 3 Cards + sharing | `track/sharing` | `src/components/cards/**`, `src/lib/share/**`, `src/app/results/[sessionId]/share/**`, `src/app/challenge/**`, `src/app/api/challenges/**`, `src/app/opengraph-image.tsx`, `src/app/dev/cards/**`, `e2e/cards.spec.ts`, `docs/WHATSAPP_SHARING.md` |
| 4 Multiplayer | `track/multiplayer` | `src/lib/rooms/**`, `src/lib/realtime/**`, `src/lib/auth/**`, `src/app/api/rooms/**`, `src/app/api/results/**`, `src/app/room/**`, `src/components/room/**`, `scripts/load-rooms.ts`, `e2e/rooms.spec.ts`, `docs/DATABASE.md`, new timestamped files in `supabase/migrations/` (never edit the init migration) |

Shared and frozen (change only after telling the lead): `src/engine/types.ts`, `src/engine/schemas.ts`, `src/engine/constants.ts`, `supabase/migrations/20261220000001_init.sql`, `src/components/ui/**`, `src/lib/results.ts`, `src/lib/analytics.ts`.

## Supabase status
Hosted project not yet connected. Local dev: `supabase start` (Docker), `supabase db reset` applies migrations, `npm run db:test` runs the RLS smoke test. Apply to the hosted project with `supabase link` + `supabase db push` once the user provides it.

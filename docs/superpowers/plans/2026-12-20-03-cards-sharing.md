# Track 3: Result Cards + Sharing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A visibly different, exportable card for every persona, native file sharing with a dependable fallback, WhatsApp invite and challenge links, and public challenge pages.

**Architecture:** Cards are React components rendered at their real pixel size (1080 wide) and exported to PNG in the browser, so preview and export match and nothing personal leaves the phone. Challenge links are rows in `shared_challenges`, created through a route handler only when the player chooses to share.

**Tech Stack:** React, Tailwind tokens, `modern-screenshot` (DOM → PNG), Web Share API, `next/og` for link previews, Supabase (admin client on the server), Zod, Vitest, Playwright.

**Spec:** design doc §9, §12; master spec §12, §13, §22. Contracts: `00-foundation.md` Global Constraints and Task 2, 4, 5, 6 interfaces.

**Owns:** `src/components/cards/**`, `src/lib/share/**`, `src/app/results/[sessionId]/share/**`, `src/app/challenge/**`, `src/app/api/challenges/**`, `src/app/opengraph-image.tsx`, `src/app/dev/cards/**`, `e2e/cards.spec.ts`, `docs/WHATSAPP_SHARING.md`.

## Review Focus
1. Browser without file sharing (desktop Firefox, WhatsApp's in-app browser) → Save image + link share, with a note on posting to Status by hand. (Task 3 test `falls back when files cannot be shared`.)
2. Player cancels the share sheet → nothing logged as shared, no error shown. (Task 3 test `cancel is not an error`.)
3. 20-character nickname of wide letters ("WWWWWWWWWWWWWWWWWWWW") → no overflow on any card or format. (Task 5 e2e `no card overflows`.)
4. Export before fonts or images finish loading → wait, then export with the right font. (Task 2 test `waits for fonts before export`.)
5. Expired or unknown challenge link → branded page with "Discover your own December personality". (Task 4 test `expired challenge shows recovery`.)

---

### Task 1: Persona cards (8 + Warming Up, 3 formats)

**Files:** Create `src/components/cards/PersonaCard.tsx`, `layouts/{FearlessLegend,ProfessionalChicken,MinisterOfExcuses,ChristmasMenace,MainCharacter,GroupChatVillain,SantasFavourite,DettyChampion,WarmingUp}.tsx`, `CardFrame.tsx`, `fitText.ts`, `src/app/dev/cards/page.tsx`. Test `src/components/cards/fitText.test.ts`, `PersonaCard.test.tsx`.

**Interfaces:**
- Consumes: `PlayerResult`, `PERSONAS`, `describeResult`, `PhotoSlot`, `Shape`, `Wordmark`, `siteUrl`.
- Produces:
  - `type CardFormat = 'story' | 'portrait' | 'square'` → 1080×1920, 1080×1350, 1080×1080.
  - `<PersonaCard result: PlayerResult; format: CardFormat; rank?: number | null; date?: string />`: a fixed-size node, `data-card-root`.
  - `fitNicknameSize(nickname: string, maxWidthPx: number, basePx: number): number` (character-width estimate; never below 0.55 × base).

Each layout must differ in more than colour: different typographic arrangement, geometry and motif placement (master spec §12), using `PERSONAS[id].colors` and `motif`. Every card contains: wordmark, nickname, persona title, one or two real stats (from `describeResult().headline` and `points`), the tagline, the invitation "What's your December personality?", and the domain from `siteUrl()` without `https://`. Rank appears only when not null. No buttons or controls on the card.

- [ ] **Step 1: Failing tests:** `fitNicknameSize` shrinks for 20 wide chars and keeps base size for "Ada"; `PersonaCard` renders title, nickname, domain and stat for every PersonaId; `solo card has no rank`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. `/dev/cards` shows every persona × format with sample results (dev only).
- [ ] **Step 4:** Run → PASS. Commit `feat(cards): distinct persona cards in 3 formats`.

### Task 2: Export to PNG

**Files:** Create `src/lib/share/exportCard.ts`. Test `src/lib/share/exportCard.test.ts`.

**Interfaces:** `exportCard(node: HTMLElement, format: CardFormat): Promise<Blob>`: awaits `document.fonts.ready` and every `<img>` inside `decode()`, then `domToBlob(node, { width, height, scale: 1, type: 'image/png' })`. Throws `ExportError` with `reason: 'timeout' | 'render'` after 8 s.

- [ ] **Step 1: Failing tests (mock `modern-screenshot`):** `waits for fonts before export` (render call happens after `fonts.ready` resolves); `passes exact size for each format`; `times out with ExportError`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Commit `feat(share): PNG export`.

### Task 3: Share helpers and WhatsApp messages

**Files:** Create `src/lib/share/share.ts`, `src/lib/share/messages.ts`. Test `src/lib/share/share.test.ts`, `messages.test.ts`.

**Interfaces:**
- `whatsappUrl(text: string): string` → `https://wa.me/?text=` + `encodeURIComponent(text)`.
- `inviteMessage(input: { code: string; url: string }): string`: master spec §13A text: "Your December reputation is on the line. I've created a DARE ME! room. Join my crew and let's see who chickens out first. {url} Room code: {code}".
- `challengeMessage(input: { personaTitle: string; completed: number; total: number; url: string }): string`: "Apparently, I'm a Certified {personaTitle without leading 'The '}. I completed {completed} out of {total} dares. Think you can beat me? Discover your own December personality: {url}".
- `shareCard(input: { blob: Blob; text: string; filename: string }): Promise<'shared' | 'cancelled' | 'unsupported'>`: uses `navigator.canShare({ files })` then `navigator.share`; `AbortError` → `'cancelled'`.
- `saveImage(blob: Blob, filename: string): void` (object URL + `<a download>`; iOS: opens the image in a new tab with "Press and hold to save").
- `copyText(text: string): Promise<boolean>`.

- [ ] **Step 1: Failing tests:** message builders produce the exact strings above and encode `&`, `?`, emoji; `falls back when files cannot be shared` (`canShare` false → `'unsupported'`, `share` not called); `cancel is not an error` (`share` rejects `AbortError` → `'cancelled'`).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Commit `feat(share): WhatsApp messages and share fallbacks`.

### Task 4: Challenge links and pages

**Files:** Create `src/app/api/challenges/route.ts`, `src/lib/share/challenges.ts`, `src/app/challenge/[challengeId]/page.tsx`, `src/app/challenge/[challengeId]/opengraph-image.tsx`, `src/app/opengraph-image.tsx`. Test `src/app/api/challenges/route.test.ts`, `src/lib/share/challenges.test.ts`.

**Interfaces:**
- `POST /api/challenges` body (Zod): `{ source: 'solo'; nickname; personaId; completed; total; points; config: GameConfig } | { source: 'room'; sessionId: string; playerId: string }`. Solo numbers are clamped and checked: `0 ≤ completed ≤ total ≤ 20`, `points ≤ completed × 100`, nickname through `sanitiseNickname`. Room source reads the row from `results` with the admin client (server is the source of truth). Response `{ id, url }`, `expires_at = now + 30 days`. Best-effort rate limit: 10 per minute per IP (in-memory map) → 429.
- `getChallenge(id: string): Promise<PublicChallenge | null>` (null when missing or expired), `type PublicChallenge = { id; nickname; personaId; completed; total; points; config: GameConfig }`.
- Challenge page: nickname, persona title and card-style hero, "{completed}/{total} dares", "Beat this score" → `/play/solo?rounds={rounds}&difficulty={difficulty}&from={id}` (track 2's setup page reads these as defaults; tell the lead to wire that if track 2 hasn't). Fires `challenge_opened`. Metadata uses public fields only.
- OG images: site default (wordmark + tagline) and per challenge (persona title + score), 1200×630.

- [ ] **Step 1: Failing tests:** `rejects impossible solo numbers` (completed 11 of 10 → 400); `creates a challenge with 30-day expiry` (admin client mocked); `expired challenge shows recovery` (`getChallenge` returns null for past `expires_at`); `rate limits after 10 per minute`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Commit `feat(share): challenge links and pages`.

### Task 5: Share page + e2e

**Files:** Create `src/app/results/[sessionId]/share/page.tsx`, `src/components/cards/SharePanel.tsx`, `e2e/cards.spec.ts`, `docs/WHATSAPP_SHARING.md`.

**Interfaces:** Consumes `loadResults`, everything above. The page shows the scaled preview of `<PersonaCard>` for me (`bundle.meId`), a format switch, and actions in this order: **Share on WhatsApp** (export → `shareCard` with `challengeMessage`; on `'unsupported'`, save the image, open `whatsappUrl(challengeMessage)` and show "Image saved. Add it to your Status from WhatsApp → Status → camera icon"), **Save image**, **Challenge a friend** (a short consent line "This creates a public link showing your nickname, persona and score for 30 days." then POST and copy/share the link; the challenge link is created once and reused), **Replay recap** (`/results/{id}`), **Play again**. Events: `image_generated`, `share_initiated`, `image_saved`. A failed export shows "Couldn't make the image. Try again or save a screenshot." with Retry.

- [ ] **Step 1: e2e tests:** `no card overflows` (for each persona × format on `/dev/cards?nick=WWWWWWWWWWWWWWWWWWWW`, every `[data-card-root]` has `scrollWidth <= 1080` and no child extends outside); `share page saves an image` (Chromium without share support → download event with `.png`); `challenge link opens challenge page` (route mocked or local Supabase).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement page and doc (how each share path works, what's logged, browser support). **Step 4:** Run `npx playwright test e2e/cards.spec.ts` → PASS.
- [ ] **Step 5:** Manual check on a real Android (Chrome) and iPhone (Safari): native share shows WhatsApp with the image attached. Write results into `docs/WHATSAPP_SHARING.md`. Commit `feat(share): share page and docs`.

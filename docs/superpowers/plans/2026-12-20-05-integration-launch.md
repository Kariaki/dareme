# Integration + Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking. Run by the lead session.

**Goal:** Merge the four tracks, prove the whole product works on real phones, get the dares approved, and launch on `dareme.app` by 23 Dec.

**Architecture:** Merge order follows dependencies: engine → solo → sharing → multiplayer. Solo plus sharing must be releasable on its own by the end of 22 Dec. Multiplayer goes live when its e2e and load check pass.

**Tech Stack:** git, Vercel, Supabase, Playwright.

**Spec:** design doc §11 (schedule, safety net); master spec §18–§27. All earlier plans in `docs/superpowers/plans/2026-12-20-0*.md`.

## Global Constraints
As in `00-foundation.md`. Nothing launches publicly until **(a)** the user has approved `docs/DARES_REVIEW.md` and **(b)** `NEXT_PUBLIC_SITE_URL=https://dareme.app` is live.

## Review Focus
1. Mid-range Android on slow 3G → landing usable within about 3 s. (Task 3 step 3.)
2. WhatsApp's in-app browser (opening an invite link from a chat) → join and play work. (Task 3 step 2.)
3. A share card made before the domain switch → never shipped publicly (gate (b)).
4. Merging tracks breaks a screen nobody's tests cover → full e2e suite runs after every merge. (Task 1.)
5. Supabase limits at peak → load check numbers and upgrade steps are ready before launch. (Task 4.)

---

### Task 1: Merge tracks (22 Dec)

- [ ] **Step 1:** For each branch in order `track/engine`, `track/solo`, `track/sharing`, `track/multiplayer`: `git merge --no-ff <branch>`, then `npm run typecheck && npm test && npx playwright test` → all pass before the next merge. Merge `track/solo` before sharing and multiplayer (it adds `@playwright/test` to the lockfile). After merging multiplayer, check its room START route refuses fewer than 2 players in a family room (the engine allows 1 because Family is also played solo), and that no route accepts JOIN, SET_CONNECTED, TRANSFER_HOST or EXPIRE from a request body.
- [ ] **Step 2:** Swap any local stubs (track 4's invite helpers) for the real `src/lib/share` functions; check `/challenge/[id]` → "Beat this score" pre-fills solo setup.
- [ ] **Step 3:** Update solo e2e to assert the real persona names (`Fearless Legend` for all completed, `Professional Chicken` for all skipped).
- [ ] **Step 4:** Commit `chore: integrate tracks`. Deploy a preview to Vercel; send the user the preview link.

### Task 2: Dares approval and artwork drop-in (21–22 Dec)

- [ ] **Step 1:** Send the user `docs/DARES_REVIEW.md`. Apply their edits in `src/content/dares.ts`; rerun `npm test` (content lint and distribution) and regenerate the sheet.
- [ ] **Step 2:** When the designer's 12 portraits arrive: put them in `public/photos/{slot}.png` (slots: 8 persona ids, `hero`, `dare-1`, `dare-2`, `group`), compress to ≤ 250 KB WebP plus PNG fallback, add them to `src/content/photos.ts`, and apply the B&W/halftone/torn-edge treatment in `PhotoSlot` (CSS filters + SVG mask). Check every card again in `/dev/cards`.
- [ ] **Step 3:** Commit `feat: approved dares and portraits`.

### Task 3: QA on real devices (22–23 Dec)

- [ ] **Step 1:** Write `docs/QA_CHECKLIST.md` from master spec §18–§21 and the Review Focus sections of every plan; tick each item with device and result.
- [ ] **Step 2:** Devices: one mid-range Android (Chrome + WhatsApp in-app browser), one iPhone (Safari), desktop Chrome. Widths 320, 360, 390, 430, 768, 1024, 1440 via Playwright screenshots.
- [ ] **Step 3:** Lighthouse mobile on `/` and `/game/[id]` with Slow 4G throttling: performance ≥ 80, accessibility ≥ 90; fix the top issues.
- [ ] **Step 4:** Accessibility pass: keyboard through solo flow, visible focus, screen-reader labels on icon buttons, reduced-motion check.

### Task 4: Production setup and launch (23 Dec)

- [ ] **Step 1:** Supabase: apply all migrations to production; anonymous sign-ins on with a raised per-IP limit; confirm RLS on all 7 tables. Run `scripts/load-rooms.ts` with N=30 against production; upgrade to Supabase Pro if connections or latency are near limits (user approved paying).
- [ ] **Step 2:** Vercel: production env vars from `.env.example`; connect `dareme.app` (user buys and points DNS); set `NEXT_PUBLIC_SITE_URL=https://dareme.app`; upgrade to Pro for commercial use.
- [ ] **Step 3:** Write `README.md` (setup, env, migrations, scripts, deploy, known limitations) and `docs/PRODUCT_SPEC.md` (short summary linking the design doc and master spec); confirm `CLAUDE.md`, `docs/DESIGN_SYSTEM.md`, `docs/GAME_LOGIC.md`, `docs/DATABASE.md`, `docs/WHATSAPP_SHARING.md`, `docs/QA_CHECKLIST.md` and `.env.example` are current.
- [ ] **Step 4:** Smoke test on production: solo game to share card and save image; challenge link opens with the right link preview in WhatsApp; a 3-phone room game to results.
- [ ] **Step 5:** If multiplayer fails the smoke test, hide the room entry points behind `NEXT_PUBLIC_ROOMS_ENABLED=false` (landing and mode select show "Rooms opening soon") and launch solo plus sharing.
- [ ] **Step 6:** Tag `v1.0.0`. Tell the user it's live, with what was verified and anything left out.

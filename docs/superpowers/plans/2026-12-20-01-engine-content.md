# Track 1: Engine + Dare Content Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Write the ~120 dares, the real dare-selection rules and the real persona engine, all fully tested, without changing any engine signature.

**Architecture:** Works only inside `src/engine/**`, `src/content/dares.ts` and `scripts/`. Replaces the internals of `pickDare` and `computeResult` from the foundation. Signatures and types in `src/engine/types.ts` stay frozen.

**Tech Stack:** TypeScript, Zod, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-20-dareme-mvp-design.md` §6–7; master spec §11 and §14. Contracts: `docs/superpowers/plans/2026-12-20-00-foundation.md` (Global Constraints and Task 2–4 interfaces apply).

**Owns:** `src/engine/select.ts`, `src/engine/persona.ts`, `src/engine/stats.ts`, `src/engine/describe.ts` (new), `src/content/dares.ts`, `scripts/export-dares-review.ts`, `docs/DARES_REVIEW.md`, `docs/GAME_LOGIC.md`, and their tests.

## Review Focus
1. Family game at Chaos difficulty → only family-safe dares, never an empty pool. (Task 2 test `family pool never empty at any setting`.)
2. 10 players × 20 rounds on a narrow pool → no player gets the same dare twice. (Task 2 test `no repeat per player at max size`.)
3. A 5-dare game and a 20-dare game with the same proportions → same persona. (Task 3 test `persona depends on rates not length`.)
4. Ties between category rules → fixed priority decides, always the same. (Task 3 test `priority order breaks ties`.)
5. A dare that slipped past the safety rules (alcohol, money, strangers) → caught by the content lint. (Task 1 test `content lint blocks banned themes`.)

---

### Task 1: ~120 dares + content lint

**Files:** Modify `src/content/dares.ts`. Test `src/content/dares.test.ts`.

**Interfaces:** Produces `DARES: Dare[]` (ids `d001`…), unchanged type.

Content rules (from master spec §14): original, Nigerian humour without forced slang or stereotypes; no danger, alcohol, sexual content, harassment, recording others without consent, private info, illegal acts, strangers, public humiliation, spending money. Every dare must be possible solo-in-a-room or with the group present; `whatsapp` actions are optional extras only (a greeting, a voice note, an appreciation message to a willing friend).

Distribution targets (test enforces minimums):
- Total **≥ 120**. Difficulty: **≥ 45 chill, ≥ 40 spicy, ≥ 30 chaos**.
- Each of the 8 categories **≥ 10**.
- `modes` includes `solo`: **≥ 60** (with `minPlayers: 1`). `friends`: **≥ 90**. `couples`: **≥ 25** (tag `two_player`). `family`: **≥ 35** (tag `family_safe`, and none of category `couples`).
- For every (mode, difficulty pool) combination there are **≥ 25** eligible dares.

- [ ] **Step 1: Failing tests** `dares.test.ts`: `meets distribution targets` (every number above); `every dare validates and ids are unique and sequential`; `text length limits` (text ≤ 140, instructions ≤ 120); `content lint blocks banned themes`: no dare text/instructions matches `/\b(drink|alcohol|shot|beer|kiss|strip|money|pay|buy|stranger|naked|dare someone to touch)\b/i`; `family dares are family_safe`.
- [ ] **Step 2:** Run `npx vitest run src/content` → FAIL.
- [ ] **Step 3:** Write the dares. Start from the master spec examples (award speech for surviving December, year in three Afrobeats titles, 20-second ridiculous Christmas business pitch, worst-voice carol, dramatic trailer for December plans, kind funny award, five-second dance without music, football-commentator Christmas meal, sincere compliment, new name and slogan for Father Christmas). Durations 10–120 s.
- [ ] **Step 4:** Run → PASS. Commit `feat(content): 120+ dares with content lint`.

### Task 2: Dare selection rules

**Files:** Modify `src/engine/select.ts`. Test `src/engine/select.test.ts`.

**Interfaces:** `pickDare(state, playerId, dares): { dareId: string; rng: number }`, unchanged.

Rules:
- Eligible = `modes.includes(config.mode)` and `minPlayers ≤ active player count` and difficulty in pool (chill → chill; spicy → chill+spicy; chaos → all).
- Weights: chill pool all 1. Spicy pool: chill 1, spicy 2. Chaos pool: chill 1, spicy 2, chaos 3.
- Avoid `usedDareIds`. If none left, allow any eligible dare this player has not had. If still none, any eligible dare not equal to this player's previous dare.
- Avoid the same category as the previous turn (any player) when another category is available.
- Deterministic: only `state.rng` drives choice.

- [ ] **Step 1: Failing tests:** `respects mode and difficulty pool` (family/chill never returns non-family or non-chill); `chaos pool favours chaos` (over 3000 picks with fresh state each time, share of chaos > share of chill); `no repeat until pool exhausted`; `no repeat per player at max size` (10 players, 20 rounds, family + chill, simulate with SKIP; per player no duplicate dareId); `family pool never empty at any setting`; `avoids back-to-back category when possible`; `deterministic for a seed`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(engine): weighted dare selection with no-repeat rules`.

### Task 3: Persona engine + descriptions

**Files:** Modify `src/engine/persona.ts`, `src/engine/stats.ts` (ranks), create `src/engine/describe.ts`. Test `src/engine/persona.test.ts`, `src/engine/describe.test.ts`.

**Interfaces:**
- `computeResult` / `computeAllResults` unchanged signatures.
- New export `choosePersona(stats: PlayerStats): PersonaId`.
- New export `describeResult(result: PlayerResult): { description: string; headline: { value: string; label: string } }`.

Rules, in priority order (first match wins; this is also the tie-break):
1. `resolved < 5` → `warming_up`.
2. `completed === resolved` and `resolved ≥ 5` → `fearless_legend`.
3. `completionRate < 0.30` → `professional_chicken`.
4. `skipRate ≥ 0.40` or `abandoned ≥ 2` → `minister_of_excuses`.
5. Let `C = completed`. `completedByDifficulty.chaos / C ≥ 0.5`, or `(spicy + chaos) / C ≥ 0.7` with `completedByCategory.mischief ≥ 1` → `christmas_menace`.
6. `(performance + creativity) / C ≥ 0.45` → `main_character`.
7. `(mischief + friendship) / C ≥ 0.45` → `group_chat_villain`.
8. `(kindness + festive + family) / C ≥ 0.45` → `santas_favourite`.
9. Otherwise → `detty_champion`.

Ranks: by points descending; equal points share a rank (1, 1, 3). `rank` and `playerCount` are null and 1 in solo.

Descriptions: one template per persona with real numbers only, for example Menace: "{completed} of {resolved} dares done, {chaos} of them Chaos. The group chat has questions." Headline stat per persona: Legend/Champion/Menace → completed/resolved; Chicken/Minister → skips; Main Character/Villain/Santa → favourite category count; Warming Up → resolved/5. No made-up percentages or global comparisons.

- [ ] **Step 1: Failing tests** with hand-built `PlayerStats` fixtures, one `it` per rule hitting exactly the boundary (for example completionRate 0.29 → chicken, 0.30 → not chicken); `priority order breaks ties` (stats matching both 5 and 6 → `christmas_menace`); `persona depends on rates not length` (5-dare and 20-dare fixtures with the same proportions → same id); `ties share rank`; `deterministic`; `describeResult uses only real numbers` (description contains `String(completed)` and no `%` unless derived from stats).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Simulation sanity test `persona spread over random play`: 2000 simulated solo games (seeded, random accept/skip with p from 0.1 to 1.0) → every persona except `warming_up` appears at least once, and no single persona exceeds 45% of games. Tune thresholds only if this fails, and update the numbers in `docs/GAME_LOGIC.md`.
- [ ] **Step 6:** Commit `feat(engine): deterministic persona engine with descriptions`.

### Task 4: Review sheet + docs

**Files:** Create `scripts/export-dares-review.ts`, `docs/DARES_REVIEW.md` (generated), `docs/GAME_LOGIC.md`.

- [ ] **Step 1:** Script prints markdown grouped by mode, then difficulty, a table per group with id, text, instructions, category, points, WhatsApp extra. Run `npx tsx scripts/export-dares-review.ts > docs/DARES_REVIEW.md`. Add npm script `dares:review`.
- [ ] **Step 2:** `docs/GAME_LOGIC.md`: state machines, points, selection rules, persona thresholds as finally tuned.
- [ ] **Step 3:** `npm run typecheck && npm test` → PASS. Commit `docs: dare review sheet and game logic`. Tell the lead the review sheet is ready (the user reviews it on 21–22 Dec).

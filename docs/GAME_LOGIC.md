# Game logic

How a DARE ME! game runs, as built in `src/engine/**`. The engine is pure: no clock, no randomness of its own, no React, Next or Supabase. Time comes in as `now`; every random choice comes from the seeded PRNG stored in the state (`state.rng`, mulberry32). The same seed and the same actions always give the same game. Solo play runs it in the browser; rooms run the same code on the server.

```
applyAction(state, action, now, dares?) → { ok: true, state } | { ok: false, error }
```

The input state is never mutated. Errors are values: `invalid_transition`, `not_your_turn`, `not_host`, `stale_turn`, `room_full`, `not_waiting`, `too_few_players`, `unknown_player`, `bad_nickname`.

## Game states

```
waiting ──START (host, enough players)──▶ in_progress ──last turn resolved──▶ completed
   │                                         │
   └──────────────── EXPIRE / everyone leaves a waiting room ──────────────▶ expired
```

| Mode | Players to start | Capacity |
|---|---|---|
| Solo | 1 | 1 |
| Family | 1 (played solo or in a room) | 10 |
| Couples | exactly 2 | 2 |
| Friends | 2 | 10 |

Players can join only while `waiting`. Turns go in join order, one turn per active player per round, for 5, 10 or 20 rounds. A player who leaves is skipped from then on; if they leave on their own turn, it times out. If the host leaves, the host moves to the first connected active player (else the first active one).

## Turn states

```
awaiting_player ──REVEAL──▶ revealed ──ACCEPT──▶ accepted ──COMPLETE──▶ completed
                               │                    │
                               ├──SKIP──────────────┴──SKIP──▶ skipped
                               └──TIME_UP / HOST_SKIP─────────▶ timed_out
HOST_SKIP also works from awaiting_player (dare never revealed, so `dareId` stays null).
```

- Only the current player can REVEAL, ACCEPT, COMPLETE or SKIP. TIME_UP comes from the current player or the host. HOST_SKIP is host only.
- An action for an earlier turn (a double tap, a slow network) gets `stale_turn` and changes nothing.
- A turn that was accepted and then skipped or timed out counts as **abandoned** (it feeds the Minister of Excuses rule).

## Points and streaks

| Outcome | Points |
|---|---|
| Chill completed | 50 |
| Spicy completed | 75 |
| Chaos completed | 100 |
| Skip / time-out | 0 |

No deductions, ever. A completed dare adds 1 to the current streak; a skip or time-out resets it to 0. `longestStreak` keeps the best run.

## Choosing a dare (`pickDare` in `select.ts`)

1. **Eligible:** the dare's `modes` include the game mode, its `minPlayers` is at most the number of active players, and its difficulty is in the pool:

   | Game difficulty | Pool | Target share of picks |
   |---|---|---|
   | Chill | chill | chill 100% |
   | Spicy | chill + spicy | chill 1/3, spicy 2/3 |
   | Chaos | chill + spicy + chaos | chill 1/6, spicy 2/6, chaos 3/6 |

   Each dare's weight is its difficulty's share divided by the number of eligible dares of that difficulty, so the lean holds even where the deck has fewer chaos dares (family games).

   If nothing is eligible, difficulty is relaxed. Mode never is: a family game only ever gets family-safe dares.
2. **No repeats:** prefer dares nobody has had this game; then dares this player hasn't had; then anything but this player's last dare.
3. **Category spacing:** avoid the category of the previous turn (any player) when another category is available.
4. **Weighted pick** using the shares above, driven only by `state.rng`.

Deck coverage (from `docs/DARES_REVIEW.md`): every mode and difficulty pool has at least 25 eligible dares at its smallest table size, so a 20-round game never repeats a dare for the same player.

## Personas (`choosePersona` in `persona.ts`)

Rates, not counts, so a 5-dare game and a 20-dare game with the same choices get the same persona. Rules run in this order; the first match wins, which is also how ties are broken.

`resolved` = completed + skipped + timed out. `C` = completed. Skip rate counts time-outs as skips.

| # | Persona | Rule |
|---|---|---|
| 1 | Warming Up | resolved < 5 |
| 2 | Fearless Legend | every resolved dare completed |
| 3 | Professional Chicken | completion rate < 0.30 |
| 4 | Minister of Excuses | skip rate ≥ 0.40, or abandoned dares ≥ 20% of resolved |
| 5 | The Christmas Menace | chaos ≥ 50% of C, or spicy + chaos ≥ 70% of C with at least 1 mischief dare |
| 6 | Main Character of the Season | performance + creativity ≥ 45% of C |
| 7 | Group Chat Villain | mischief + friendship ≥ 45% of C |
| 8 | Santa's Favourite | kindness + festive + family ≥ 45% of C |
| 9 | Detty December Champion | everything else |

The thresholds live in `PERSONA_RULES` (`src/engine/persona.ts`).

**Spread check** (test `persona spread over random play`): 2,000 seeded solo games, each with a random completion chance between 10% and 100%, random rounds and difficulty. Every persona appears and none goes over 45%. Current result: Minister 40%, Chicken 22%, Menace 12%, Legend 11%, Santa 6.5%, Champion 6%, Main Character 3%, Group Chat Villain 0.4%. The Villain is rare in solo because only about a quarter of solo dares are mischief or friendship; group dares lean that way, so it comes up more in rooms. Real players complete more dares than this model assumes, which shifts results away from Minister and Chicken.

## Ranks

Multiplayer only. By points, highest first; equal points share a rank (1, 1, 3). Solo results have `rank: null`.

## Result copy (`describeResult` in `describe.ts`)

One sentence per persona and one headline stat, built only from the player's real numbers. No invented percentages, no comparisons with other players outside the room.

| Persona | Headline | Example sentence |
|---|---|---|
| Legend, Champion, Menace | completed/resolved, "dares done" | "8 of 9 dares done, 5 of them Chaos. The group chat has questions." |
| Chicken, Minister | passes, "dares passed" | "4 passes and a reason ready for every one. 6 of 10 dares done." |
| Main Character | performance + creativity count | "6 performance or creativity dares done. The spotlight found you, as usual." |
| Group Chat Villain | mischief + friendship count | "6 mischief or friendship dares done. Everyone is talking about you." |
| Santa's Favourite | kindness + festive + family count | "6 kind, festive or family dares done. Santa has made a note." |
| Warming Up | resolved/5 | "3 of 5 dares played. Play 2 more dares to unlock your persona." |

In rooms the sentence ends with "Ranked 2 of 4 in the room."

## Dare content rules

From master spec §14, enforced by `src/content/dares.test.ts`: original, warm Nigerian humour without forced slang or stereotypes. Never danger, alcohol, sexual content, harassment, recording people without consent, private information, illegal acts, strangers, public humiliation or spending money. A word list blocks the obvious slips. WhatsApp actions are optional extras: the app opens WhatsApp with the message ready and the player decides whether to send.

Who can get each dare is set by its group in `dares.ts` (solo-able, needs a second player, needs 3+, couples only, family-safe or not). The `family_safe`, `two_player` and `group` tags are derived from that group.

**Approval:** all 132 dares (d001–d132, mix 52 chill / 47 spicy / 33 chaos) were reviewed and approved by the product owner on 20 Dec 2026, as listed in `docs/DARES_REVIEW.md`. Any change to a dare after this needs a new review. Never renumber ids: saved games store them.

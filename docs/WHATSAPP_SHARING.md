# WhatsApp sharing

How DARE ME! gets a persona card from a phone onto WhatsApp Status, and what we log on the way. Nothing is ever sent or posted for the player: every path ends with the player pressing a button inside WhatsApp.

## The card

- `<PersonaCard result format rank? date?>` (`src/components/cards/PersonaCard.tsx`) renders the card at its real size: **story** 1080×1920 (Status), **portrait** 1080×1350 (feed), **square** 1080×1080. The share page shows the same node scaled down, so the preview is the export.
- Nine layouts in `src/components/cards/layouts/`: each persona has its own composition (scoreboard, egg, press statement, wanted poster, movie poster, group chat, arched window, Bauhaus tiles, plus the Warming Up draft card). Colours and motif come from `PERSONAS`.
- Every card carries the wordmark, nickname, persona title, a real headline stat, points, the tagline, "What's your December personality?" and the domain from `siteUrl()`. Rank appears only in rooms.
- Long names: `fitNicknameSize` shrinks the nickname to fit one line, down to 0.55× the base size, then lets it wrap. Titles are sized so no word breaks mid-way. The e2e `no card overflows` renders all 27 persona × format cards with "WWWWWWWWWWWWWWWWWWWW" and checks every text block stays inside its card and its own box.
- `/dev/cards` (development only) shows every card. Query: `?nick=`, `?persona=`, `?format=`, `?rank=`, `?scale=`.

## Export

`exportCard(node, format)` (`src/lib/share/exportCard.ts`) waits for `document.fonts.ready` and for every `<img>` in the card to decode (a broken image is skipped, not fatal), then renders the DOM to PNG in the browser with `modern-screenshot` at scale 1. It gives up after 8 s with `ExportError('timeout')`; a render failure is `ExportError('render')`. The card never leaves the phone to be made.

When export fails the share page says "Couldn't make the image. Try again or save a screenshot." with a Retry button.

## Share paths (share page, `/results/[sessionId]/share`)

Actions, in order: **Share on WhatsApp**, **Save image**, **Challenge a friend**, **Replay recap**, **Play again**. A format switch (Status 9:16 / Feed 4:5 / Square 1:1) sits under the preview.

### 1. Share on WhatsApp

1. The PNG for the chosen format is exported as soon as its preview shows, and kept per format. iOS opens the share sheet only right after a tap, so the tap must not wait for an export. If the image isn't ready yet, the tap exports first.
2. If the browser can share files (`navigator.canShare({ files })`), open the native share sheet with the PNG and the challenge message. The player picks WhatsApp (or anything else).
   - Player closes the sheet (`AbortError`): nothing is logged and nothing is shown.
   - Any other refusal (for example `NotAllowedError` when the tap's user activation ran out during export) counts as "cannot share files" and goes to step 3.
3. Otherwise (desktop Firefox, WhatsApp's in-app browser, older browsers): save the image, open `https://wa.me/?text=<challenge message>` in a new tab, and show: "Image saved. Add it to your Status from WhatsApp → Status → camera icon". If the browser blocks the new tab, an "Open WhatsApp" link appears in the note instead.

The text in both cases is the challenge message. Without a challenge link it points at the home page; with one, at the challenge.

### 2. Save image

`saveImage` downloads the PNG through an `<a download>` link. On iPhone and iPad, Safari puts downloads in Files rather than Photos, so the image opens in a new tab with "Press and hold to save"; if that tab is blocked it downloads instead.

### 3. Challenge a friend

1. The first tap shows the consent line: "This creates a public link showing your nickname, persona and score for 30 days." and **Create link** / **Not now**. Nothing is created before **Create link**.
2. `POST /api/challenges` creates the row and returns `{ id, url }`. The link is stored on the phone (`localStorage['dareme:challenge:<sessionId>']`) and reused: the player never creates a second link for the same game.
3. The panel then shows the link, **Send the challenge** (a `wa.me` link with the challenge message) and **Copy challenge**.

### 4. Room invite

`inviteMessage({ code, url })` and `whatsappUrl(text)` in `src/lib/share/messages.ts` build the lobby's invite link (track 4 uses them). Text: "Your December reputation is on the line. I've created a DARE ME! room. Join my crew and let's see who chickens out first. {url} Room code: {code}".

## Messages

| Builder | Text |
|---|---|
| `challengeMessage` | Apparently, I'm a Certified {title without "The "}. I completed {completed} out of {total} dares. Think you can beat me? Discover your own December personality: {url} |
| `challengeMessage` (Warming Up) | Apparently, I'm still warming up. I completed {completed} out of {total} dares. … |
| `inviteMessage` | see above |

`whatsappUrl` encodes with `encodeURIComponent`, so `&`, `?`, `#` and emoji survive.

## Challenge links

- `POST /api/challenges`, body either
  - `{ source: 'solo', nickname, personaId, completed, total, points, config }`: checked on the server (`0 ≤ completed ≤ total ≤ 20`, `completed × 50 ≤ points ≤ completed × 100`, nickname through `sanitiseNickname`, known persona, valid `GameConfig`), or
  - `{ source: 'room', sessionId, playerId }`: the server reads the stored `results` row (persona, stats, nickname, config) and ignores any numbers in the request. Only the player who owns that result (same `auth.uid()`) may publish it.
- Rows go to `shared_challenges` with `expires_at = now + 30 days`, written with the admin client. There is no client read policy.
- Rate limit: 10 creations per minute per IP, in memory per server instance (best effort) → 429.
- `/challenge/[id]` reads one row on the server. Live: nickname, persona title and tagline, "{completed}/{total} dares", points, **Beat this score** → `/play/solo?rounds=…&difficulty=…&from=<id>`. Unknown, malformed or expired: a branded page with "Discover your own December personality".
- Link previews: `src/app/opengraph-image.tsx` (site) and `src/app/challenge/[challengeId]/opengraph-image.tsx` (persona title + score), 1200×630. They use next/og's built-in font because Satoshi ships only as woff2.

## What we log

Share events record **intent**, never delivery: we cannot know whether a post went out.

| Event | When | Props |
|---|---|---|
| `image_generated` | A PNG export succeeded (made ahead of the tap, once per format viewed) | `format` |
| `share_initiated` | Native sheet returned "shared" (`method: native`), or the fallback opened WhatsApp (`wa_link`), or the player tapped Send the challenge (`wa_challenge`) or Copy challenge (`copy_link`) | `method`, `format` |
| `image_saved` | Save image, or the save step of the fallback (`via: share_fallback`) | `format`, `via?` |
| `challenge_opened` | The challenge page loaded for a live challenge | `challenge`, `persona` |
| `challenge_started` | Beat this score tapped | `challenge` |
| `replay` | Play again tapped on the share page | `from` |

A cancelled share sheet logs nothing.

## Browser support

| Browser | Share on WhatsApp | Save image |
|---|---|---|
| Android Chrome | Native sheet with PNG attached | Download to Downloads / Gallery |
| iOS Safari 15+ | Native sheet with PNG attached | New tab, press and hold to save to Photos |
| Desktop Chrome / Edge (macOS, Windows) | Native sheet where the OS supports file share; otherwise fallback | Download |
| Desktop Firefox | Fallback: save + wa.me link + Status note | Download |
| WhatsApp / Instagram in-app browsers | Fallback (file share is usually missing) | Download or long-press, depending on the app |

Automated (Playwright, Chromium): save downloads a real PNG; without Web Share the fallback downloads the PNG and opens a `wa.me` link with the exact challenge text; a cancelled sheet shows nothing; creating a challenge against local Supabase opens a working challenge page and the link is reused after reload; unknown challenge shows the recovery page.

## Manual check on real phones

**Not done yet** (no devices in the build environment). Before launch, on a real Android phone (Chrome) and iPhone (Safari), with the site on its public URL:

1. Finish a solo game, open the share page, tap **Share on WhatsApp**: the sheet lists WhatsApp, and WhatsApp opens with the image attached and the text as caption. Post it to Status.
2. Tap **Save image**: Android saves to the gallery; iPhone opens the image, press and hold → Save to Photos.
3. **Challenge a friend** → **Create link** → **Send the challenge**: WhatsApp opens with the text and link; the link preview shows the challenge OG image; opening it on another phone shows the challenge and **Beat this score** starts a game with the same settings.
4. Open the share page inside WhatsApp's in-app browser: the fallback note appears and the image saves.

Record results here (device, OS, browser, pass/fail, notes):

| Device | OS / browser | Share sheet | Save | Challenge | Notes |
|---|---|---|---|---|---|
| | | | | | |

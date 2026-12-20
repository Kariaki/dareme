# DARE ME! design system

Placeholder phase: real portraits and the full poster treatment arrive later. Everything here is built so that pass changes styling, not structure. Preview at `/dev/design` (dev only).

## Colour
| Token | Hex | Use |
|---|---|---|
| `ink` | #0B0B0B | dark backgrounds, type |
| `cream` | #F9F5E6 | light backgrounds, type |
| `cherry` | #FF3B3B | energy, reveals, the "!" |
| `pine` | #0E6B4D | festive gameplay |
| `yellow` | #FFC700 | primary actions |
| `violet` | #7A5AFB | alternate personas |
| `whatsapp` | #25D366 | sharing actions only |
| `pink` | #FF6FB5 | Main Character persona |

Tailwind utilities: `bg-ink`, `text-cream`, `ring-yellow`, etc. Persona colour sets live in `src/engine/personas.ts`.

## Type
- `font-display`: Satoshi 500/700/900 (local, ITF Free Font License). Headlines: `font-black`, tight leading (`leading-[0.85]`), tight tracking.
- `font-sans`: Inter for interface text and long dare instructions.

## Primitives (`src/components/ui`)
- `Button` variants `primary | secondary | danger | whatsapp | ghost`, sizes `md | lg`, min height 48px, chunky offset shadow that presses down.
- `Screen` tones `ink | cream | pine | cherry | violet | yellow`: full `100dvh`, safe-area padding, 430px column centred on desktop.
- `Wordmark` stacked DARE / ME with the cherry "!".
- `PhotoSlot` the only way to show a portrait (placeholder until `src/content/photos.ts` lists the slot).
- `Shape` decorative SVGs: jagged, star, bolt, crown, underline, arrow.
- `AvatarPicker` / `Avatar`, `NicknameField` (20-character cap, live count).

## Rules
- Touch targets ≥ 44px, visible yellow focus ring, `prefers-reduced-motion` respected globally.
- No glassmorphism, purple-blue gradients, glow, or generic rounded-card grids (master spec §6).
- Emoji are placeholders for avatars only; remove them from visuals in the art pass.

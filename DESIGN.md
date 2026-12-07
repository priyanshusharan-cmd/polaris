# Polaris — design system

Outreach portal and knowledge repository for India's polar science (SIH26063, NCPOR / MoES).
Prototype frontend for the OOM mini project. Mock data only, no backend.

## Look
- **Ground:** polar night `--night #050d16`, raised `--deep`, cards `--panel` / `--panel-2`, hairlines `--line`.
- **Ink:** `--ice` (primary), `--frost` (secondary), `--mist` (muted).
- **Accents:** `--glacier #7fd8ea` (links, focus, eyebrows), `--aurora #5cf2b0` (success, live, data), `--sun` (pending), `--ember` (rejected/changes).
- **Never violet or lavender.**
- **Type:** Instrument Serif for display (`.display`, italic for emphasis), Geist for UI, Geist Mono for eyebrows/data (`.eyebrow`, `.mono`).
- **Radius:** 8 / 14 / 22px. Cards 22px, inputs 14px, chips/buttons full pill.
- Tailwind v4 tokens: `bg-night bg-deep bg-panel bg-panel-2 border-line border-line-strong text-ice text-frost text-mist text-glacier text-aurora text-sun text-ember font-display font-mono`.

## Layout
- Every block sits inside `.wrap` (max 1320px, side gutter clamp(16px, 4vw, 48px)): equal left/right edges.
- App pages start with `<PageHeader>` (it clears the fixed 68px nav).
- One column at 390px, buttons full width on phones, every control ≥ 44px tall.

## Motion
- Things enter once on mount (`<Enter>`), never fade in on scroll.
- Hover: linked card lifts 2px (`<Card href>`), photo zooms 1.03 inside its frame (`<Photo>` in a `.group`), buttons step up 1px and press to 0.97, underlines draw.
- No tilt, no carousels, no auto-rotating tabs, no parallax on text.
- Layout changes (filtering, moving cards between columns) animate with `motion` `layout` / `AnimatePresence`.
- Loops that run past 5s need a pause control. Respect `useReducedMotion()`.
- Easing `[0.22, 1, 0.36, 1]` (ease-out-expo), 200–300ms for UI, 600–900ms for entrances.

## Copy
- Plain, specific, no hype words ("revolutionary", "seamless", "unlock", "cutting-edge", "elevate").
- Headings name a thing; buttons are verb + object ("Search the archive", "Submit for review").
- No captions under images. No lorem ipsum.

## Shared building blocks (do not fork)
- `src/components/ui.tsx`: Button, Arrow, Card, Photo, Chip, StatusChip, TypeBadge, PageHeader, Enter, Stat, formatNumber, formatDate.
- `src/lib/store.tsx`: `usePolaris()` exposes role, setRole, resources (seed + uploaded, with live status), addResource, transition(id, to, note), history, posts, addPost, updatePost, reset, ready.
- `src/lib/workflow.ts`: lifecycle transitions, labels and tones (mirrors the UML state diagram).
- `src/lib/types.ts`: domain model (mirrors the UML class diagram).
- `src/data/*`: expeditions, stations, resources, photos (`photo(base, size)`, `srcSet(base)`).

## UML ↔ UI map
| UML | Where it shows |
|---|---|
| Use case: Browse / Search archive | `/archive`, `/archive/item` |
| Use case: Request dataset access («extend») | restricted item → request form |
| Use case: Upload resource («include» login/role) | `/upload` (Researcher) |
| Use case: Review / approve | `/admin` (Admin) |
| Use case: Generate & schedule outreach post | `/studio` |
| Use case: View analytics | `/analytics` |
| Class diagram | `src/lib/types.ts` |
| State diagram (Resource lifecycle) | `src/lib/workflow.ts`, status chips, admin board |
| Sequence: upload → review → publish → post | the demo flow across `/upload` → `/admin` → `/studio` |

# Design

## The idea
Every Indian classroom has painted wall charts: one tall picture, labelled in two languages, that shows how a thing is built. Polaris is that chart for the polar world, alive. It is one vertical section from the pole star to the sea bed, and every record hangs where it was collected.

One orange line runs through everything. It marks where you are, what you can press, and what is moving. Nothing else is orange.

## Layers
| Layer | Colour | Instrument | Ink on top |
|---|---|---|---|
| Air वायु | Ultramarine through cerulean to a peach horizon | Weather balloon | Light, then dark near the horizon |
| Surface धरातल | Snow, dawn, five stations | | Dark |
| Ice हिम | White to deep glacier blue | Ice drill | Dark, turning light 56% of the way down |
| Sea सागर | Teal to near-black blue | Water sampler | Light |
| Bed तल | Ochre and red clay with dropped stones | Sediment corer | Cream |

Pages other than the home page open on the horizon and are printed on the snow below it. Every page ends in the sediment. No violet.

## Tokens
In [`globals.css`](src/app/globals.css): `--ground`, `--card`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--orange`, plus `--blue`, `--green`, `--amber`, `--red` for states. Put `.on-dark`, `.on-bed` or `.on-light` on a section and every token inside it follows. Corners are 4, 6 and 10 px.

## Type
Anek Latin and Anek Devanagari, by the Indian foundry Ek Type, for everything. Its width axis is part of the voice: layer names widen from 75% to 105% as the instrument reaches them. Headlines are 600 weight, sentence case, tracked to -0.03em. Numbers in tables and tags are tabular.

## The scene
- [`world/shader.ts`](src/components/world/shader.ts) paints the section. The four boundaries arrive as screen positions measured from the page, so layers and content always meet.
- [`world/instruments.ts`](src/components/world/instruments.ts) builds the four instruments. Each is clipped to its own layer, which is how one becomes the next.
- [`world/world.tsx`](src/components/world/world.tsx) reads the page and runs the frame.
- [`world/governor.ts`](src/components/world/governor.ts) lets the backdrop go soft on a slow device and brings it back. The line and the instruments are always drawn at the screen's own resolution.

| Attribute | Meaning |
|---|---|
| `data-scene` | `section`, `dawn` or `night` |
| `data-edge` | Top of the `surface`, `sea` or `bed` |
| `data-height` | Metres. The tag on the line reads between these |
| `data-follow` | Gets `--p` from 0 to 1 as the instrument arrives |
| `data-paint` | Layer the page paints itself until the scene is ready |

## Motion
- Things are let down from above: button fills, menus, section lines.
- Movement on the home page is tied to the descent, never to a timer.
- A photograph in a list becomes the photograph on its page through View Transitions.
- One easing, `cubic-bezier(0.22, 1, 0.36, 1)`.
- With reduced motion the scene holds still, nothing swings, and every record is already open.

## State is a mark
[`status-mark.tsx`](src/components/status-mark.tsx) draws a record's state as a length of line: dashed for a draft, one tick when submitted, doubled in review, a gap when changes are needed, an open end when approved, a solid end when published.

## Words
Plain and specific. Buttons say what they do. Errors say what is wrong and what to do about it. No invented totals: every number comes from the records.

# Tower art style (for the class art tasks)

The reference is `src/rpg/classes/theorist.tsx` and `theorist.css`. Every class looks like it belongs in the same game as that one.

## What you own
- `src/rpg/classes/<id>.tsx`: default export `ClassArt` (`src/rpg/types.ts`) with `Background`, `Companion` and `items` (exactly the six ids of your class in `catalog.ts`).
- `src/rpg/classes/<id>.css`: your four palette tokens (dark and light) and your animations.
- Your own test file. Do not edit `catalog.ts`, `types.ts`, `iso.ts`, `kit.tsx`, `shared.tsx` or another class.

## Grid (iso.ts)
- 2:1 isometric. `+gx` runs down-right, `+gy` down-left, `+gz` up. One tile is 32×16 px; one height unit is 20 px (`Z_UNIT`).
- Room: `ROOM_VIEWBOX` = `0 0 416 400`, a 12×12 floor, walls 8 units high, back corner at `ROOM_ORIGIN`. `Background` draws in room coordinates. Use `roomPt(gx, gy, gz)`, or `<OnWall side="left|right">`, to draw flat in wall coordinates (192×160, y = 160 on the floor). Left wall: x = 0 at the front corner. Right wall: x = 0 at the back corner.
- Items and the companion each draw in a 120×120 local box (`ITEM_BOX`):
  - **Floor items** (sig3–sig6) stand on `ITEM_ANCHOR` (60, 100), which is grid (0, 0, 0) for `project()`. Keep the footprint within about ±1.25 tiles, and draw them in iso with `IsoBox`, `IsoCylinder`, `isoBox` and `isoEllipse`. Add a `<FloorShadow>`.
  - **Wall items** (sig1 is on the left wall, sig2 on the right): draw a flat, frontal picture whose bottom edge is centred on (60, 100). The frame shears it onto the wall and scales it ×0.8. Text on a wall stays readable.
  - Slot positions and scales are fixed in `SLOT_PLACEMENT`. Art never moves a slot.
- **Keep these wall areas free in your Background**, because sig1 and sig2 hang there:
  - left wall, x ≈ 73–163;
  - right wall, x ≈ 51–147.

  Both are in wall coordinates, and both run from about y = 20 down to the picture's bottom edge near y = 98. Keep tall background features away from where the floor items stand.
- **Floor items** stay inside their box (y ≥ 0). Only the hanging `light` may go above it.
- **The companion** is also shown alone in dialogs, the class picker and the profile, through `viewBox="6 6 108 108"`. Keep it within that square.
- **The shop** shows each item alone in an 84 px cell (`viewBox="0 0 120 120"`). Make sure it still reads at that size.

## Line and colour
- Outlines: `INK` at `STROKE` (1.5), with round joins (`line` from `kit.tsx`). Inner detail lines use `STROKE / 2`.
- Light comes from the upper left. A box's top face takes the colour as is; its left face takes `shade(c, 18)` and its right face `shade(c, 36)`. `IsoBox` and `IsoCylinder` do this for you.
- **Colours are tokens only.** Use your palette (`palette.primary`, `secondary`, `accent`, `glow`), the shared tokens (`TOKENS.paper`, `glass`, `metal`, `night`, `shadow`, `INK`), and `shade`, `tint` or `mix` of those. Never write a hex, `rgb()` or `hsl()` value in a `.tsx` file; a test checks this. Hex values belong only in your `.css` palette, once for dark and once for light (`prefers-color-scheme: light`).
- **Ids.** An id for a `clipPath`, gradient or mask comes from `useSvgId('name')` (iso.ts), used as `url(#${id})`. An item can appear twice on a page, and React's own ids contain colons.
- **Cylinders on their side** (an ingot, a spool, a tube): use `<IsoLyingCylinder axis="gx|gy" …>` (kit.tsx) or `isoLyingCylinder()` (iso.ts).
- **Art is decorative.** The tower hides it from screen readers and labels each slot itself, so you do not need `aria-*` on your art.
- **No named colours.** `fill="white"` and `oklch()` are not allowed. In your CSS, colour values may appear only inside the `:root` palette blocks; a test checks this.

## Motion
- Each item has **one** meaningful CSS animation that says what the item does: a flame flickers, a rete turns, a page turns. The Background may add one ambient animation (stars twinkle). The companion has `idle` (blink or bob), `react` (about 1.2 s after a click) and `celebrate` (a level-up), keyed on the `is-<mood>` class of its root.
- Put every `animation:` under `.rpg-animate` (the tower sets that class only when motion is allowed; thumbnails and reduced motion render still). Name every class and keyframe `rpg-<id>-*`, so Project 3 can replace them. A test checks both rules.
- For a transform, use `transform-box: fill-box` and percentage origins. If the pivot is not the centre of the element's box, add an invisible shape that makes it so. See `rpg-theorist-scope` and `rpg-theorist-rete`.
- Keep animations slow and small. No flashing faster than about 3 times a second.

- **Loading.** Each class file is loaded on its own when first needed (`classes/index.ts`, `loadClassArt` and `useClassArt`). Keep the default export and import your `.css` from your `.tsx`.

## Checklist
- The thing looks like the real object; a student of that specialty would recognise it.
- All six items render, with no overflow at 1280 px or 400 px (the tower e2e test). Take screenshots of the full tower at both widths, in light and dark.
- Reduced motion leaves everything still.

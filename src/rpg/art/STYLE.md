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
- Leave the back-left of the left wall (wall x 70–150) and the middle of the right wall (x 60–140) free in your Background: sig1 and sig2 hang there. Keep tall background features away from where the floor items stand.

## Line and colour
- Outlines: `INK` at `STROKE` (1.5), with round joins (`line` from `kit.tsx`). Inner detail lines use `STROKE / 2`.
- Light comes from the upper left. A box's top face takes the colour as is; its left face takes `shade(c, 18)` and its right face `shade(c, 36)`. `IsoBox` and `IsoCylinder` do this for you.
- **Colours are tokens only.** Use your palette (`palette.primary`, `secondary`, `accent`, `glow`), the shared tokens (`TOKENS.paper`, `glass`, `metal`, `night`, `shadow`, `INK`), and `shade`, `tint` or `mix` of those. Never write a hex, `rgb()` or `hsl()` value in a `.tsx` file; a test checks this. Hex values belong only in your `.css` palette, once for dark and once for light (`prefers-color-scheme: light`).
- An id (a `clipPath`, a gradient) must come from `useId()` with the colons stripped, since an item can appear twice on a page.

## Motion
- Each item has **one** meaningful CSS animation that says what the item does: a flame flickers, a rete turns, a page turns. The Background may add one ambient animation (stars twinkle). The companion has `idle` (blink or bob), `react` (about 1.2 s after a click) and `celebrate` (a level-up), keyed on the `is-<mood>` class of its root.
- Put every `animation:` under `.rpg-animate` (the tower sets that class only when motion is allowed; thumbnails and reduced motion render still). Name every class and keyframe `rpg-<id>-*`, so Project 3 can replace them. A test checks both rules.
- For a transform, use `transform-box: fill-box` and percentage origins. If the pivot is not the centre of the element's box, add an invisible shape that makes it so. See `rpg-theorist-scope` and `rpg-theorist-rete`.
- Keep animations slow and small. No flashing faster than about 3 times a second.

## Checklist
- The thing looks like the real object; a student of that specialty would recognise it.
- All six items render, with no overflow at 1280 px or 400 px (the tower e2e test). Take screenshots of the full tower at both widths, in light and dark.
- Reduced motion leaves everything still.

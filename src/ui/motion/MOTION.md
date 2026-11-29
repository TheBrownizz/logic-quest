# The motion language (read this before animating anything)

> **Main-chunk files (anything statically imported from `src/main.tsx`: App, MapScreen, StageScreen, Stars, run/*, Collection, rpg/HeaderBar, SaveMenu…) may import from Motion ONLY `MotionConfig`, `useReducedMotion`, `useReducedMotionConfig` (from `motion/react`) and types — no `m`, `LazyMotion`, `useSpring`, `animate`, subpaths or anything else (allow-list) nor `PathDraw`, `SignalPulse`, `bumpProps`, `motionMath`, `MotionScope`. Use the Web-Animations primitives from `src/ui/motion` (the barrel `index.ts` exports only those). `tests/ui/motionChunks.test.ts` walks the static import graph and fails CI otherwise.**
>
> **Check your work in dev too (`npx vite`): React StrictMode mounts every component twice there. e2e runs the production build, where it doesn't. `tests/e2e/motion-dev.spec.ts` runs the celebration against the dev server; copy it for any primitive that keeps refs across effects.**

Spec: `docs/superpowers/specs/2026-11-29-motion-design.md` §3 and §5 (binding). Plan: `docs/superpowers/plans/2026-11-29-motion.md`.
Exemplars to copy: `src/ui/lab/SolveCelebration.tsx` (celebration) and `src/ui/lessons/widgets/GateToy.tsx` (explanatory pulse).

## The five rules

1. **Logic is instant. Motion only decorates.** Grade, save, award XP and update `aria-*` and test-visible logic state first, synchronously.
   Never `await` an animation, never put a grade/save behind a timer, never disable a control "until the animation ends".
2. **New input wins.** Input arriving mid-animation jumps to (or retargets toward) the new state. Never queue.
   Recipes: remount with a new `key` (SignalPulse), cancel the previous `Animation` (useShake), or let Motion retarget (`animate` prop change).
3. **Only `transform`, `opacity`, SVG `pathLength`/`pathOffset`/`stroke-dashoffset`.** No width/height/top/left/cx/fill transitions.
   Colour may *switch* instantly; fade an overlay's opacity if you want it to glow in (see `.gt-bulb-on`).
4. **Reduced motion = final state at once.** A fade ≤ 120ms (`reducedFade`) is allowed, movement is not. Every primitive does this for you;
   for anything you schedule yourself (timers, rAF, pathLength) check `useMotionReduced()`.
5. **Theme tokens only, both themes, works at 400px.** Colours come from `var(--…)` in `theme.css`. A slide must never create a horizontal scrollbar.

## Tokens (`tokens.ts`)

| token | value | use |
|---|---|---|
| `dur.fast` | 0.15s | press/toggle feedback, a bump, the lamp glow |
| `dur.base` | 0.24s | pop, shake, small entrances |
| `dur.slow` | 0.32s | screen/step transitions, Reveal/Stagger items |
| `dur.explain` | 0.28s | one explanatory segment (a pulse across one wire) |
| `dur.explainMax` | 0.9s | cap for a whole explanation in a widget |
| `dur.celebrate` | 1.6s | cap for a whole celebration (must be skippable) |
| `ease.out` / `ease.inOut` / `ease.linear` | cubic-beziers | arrivals / A→B travel / signals |
| `spring.snappy` / `soft` / `bouncy` | `visualDuration` springs | for `m.*` (knobs / panels / rewards) |
| `dist.shake` 6, `dist.rise` 10, `dist.slide` 24 | px | keep movement small |
| `gap.tight` .035, `gap.base` .06, `gap.reward` .16 | s | stagger gaps: rows / cards / stars |
| `reducedFade` | ≤ 0.12s opacity | the only animation allowed under reduced motion |
| `ms(s)`, `cssEase(c)` | helpers | timers; WAAPI easing strings |

Budgets: feedback 120–250ms, transitions 200–350ms, explanations ≤ 900ms total, celebrations ≤ 1.6s and skippable.

## Which primitive when

| you want | use | chunk |
|---|---|---|
| one block entering (a panel, a result line) | `<Reveal delay y inView instant>` | any |
| a list/grid entering one by one (cards, rows) | `<Stagger gap delay>` + `<StaggerItem as="li">` (any depth, document order) | any |
| a reward appearing (star, badge, new chip) | `<Pop delay from instant>` | any |
| a wrong answer | `const [ref, shake] = useShake()`; call `shake()` right after grading | any |
| a number changing (score, XP, coins) | `<CountUp value from duration delay prefix>` / `useCountUp(value)` | any |
| something flying to the header (XP, coins) | `<FlyTo to="xp"\|"coins" fly onLand ghost>` + `holdFlyTarget` (see celebration) | any |
| a target reacting to landings | `useFlyTarget(name)` (header already does it) | any |
| a celebration | `useSkippable(totalMs, !reduced)` + `instant={skipped}` on the parts, timings from a pure timeline fn | any |
| a line drawing itself (K-map group, edge) | `<PathDraw d delay duration show>` | lazy only (`m`) |
| a signal travelling a wire | `<SignalPulse points from to start duration key>` timed by `pulseSchedule(net)` | lazy only (`m`) |
| several values or bespoke widget motion | `m.*` from `motion/react` with tokens (`spring.*`, `dur.*`) | lazy only (`m`) |
| an `m` element bump keyed by a counter | `{...bumpProps(n)}` | lazy only (`m`) |
| screen change | `PageTransition` (already wired in `App.tsx`) | - |

"any" primitives use the Web Animations API (`waapi.ts`: `enter`, `pop`, `shake`, `bump`, `play`), so they cost the main chunk almost nothing.

### Pure helpers (unit tested in `tests/ui/motion.test.ts`)
- `pulseSchedule({ nodes, wires }, { wire, gate, maxTotal })` → `{ wires[id]: {start, duration}, arrival[node], order, total }`.
  Topological: a wire leaves its driver only after every pulse into the driver arrived (+ gate delay); scales down to `maxTotal` (0.9s).
  Throws on a cycle: a latch's feedback loop needs its own repeating schedule. Show a node's new value at `arrival[node]`.
- `polylineKeyframes(points)` → `{x, y, times}` for constant-speed travel.
- `countUpValue(from, to, t)`, `countUpDuration(delta)` (0.3–0.6s), `celebrationTimeline(stars, gained, land)` (always ≤ 1.6s).
- Ripple carries: use the real `arrivalTimes` from `src/logic/circuit` scaled into `dur.explainMax`, never invented delays.

## Bundle (why some primitives are not Motion)

Measured with `npm run build` (main chunk `index-*.js`, baseline 173.40 kB gzip, budget +12 kB):
- `MotionConfig` at the root: ~+1 kB. Our main-chunk primitives: ~+2 kB. Task 1 total: see the report.
- A `LazyMotion` at the root would cost **~+10 kB**: Motion keeps its feature registry in `VisualElement.mjs`, so the root drags the
  whole VisualElement (and the animation engine it imports) into the main chunk. Any `m.*` in a main-chunk file costs about the same.
- So: **Motion's runtime lives in `MotionScope`** (LazyMotion `strict` + `domAnimation`), which `lazyWithMotion()` loads together with
  every lazily loaded screen in `App.tsx` (lessons, rooms, exam, boss, tower, profile, RPG dialogs). Its features arrive by dynamic import.
- **Main-chunk files must not import `m`** (enforced by `tests/ui/motionChunks.test.ts`) (`MapScreen`, `StageScreen`, `Stars`, `run/*`, `rpg/HeaderBar` incl. `Toasts`, `SaveMenu`, `App`).
  Use the "any" primitives there. If you think you need `m` in one, measure first; it is ~8–10 kB.
- An `m.*` element outside a MotionScope renders statically (no animation, no error). A new lazy screen must be created with `lazyWithMotion`.
- `domAnimation` has no `layout` and no drag. Don't use `layout`/`layoutId` (they'd silently do nothing).
- Never import `motion` (the full component) — `strict` throws. Import `m` and helpers from `motion/react`.

## Caveats
- **Fixed overlays during a page transition.** For its 320ms, `.page` has a transform, which makes it the containing block for any
  `position: fixed` element inside the screen (`.overlay`, a dialog). An overlay opened in that window is positioned relative to the page
  and moves with it. Render modals outside `<main>` (as the RPG dialogs and SaveMenu are) or open them after the transition.
- **StrictMode (dev).** Effects run mount → cleanup → mount. Never set a ref "for good" in a cleanup (`unmounted = true`); use an
  `alive` ref set true in the effect body and false in its cleanup (FlyTo). Timers and holds must be released in cleanups and re-created.
- **Holds.** Hold/land only targets with an amount > 0, and always schedule a safety release just after your timeline's end
  (SolveCelebration: `tl.end + 300ms`); a held header that never releases is the worst failure here.
- **Level-ups.** The level-up dialog opens at once, so a gain that raises the level does not hold the header's XP (`RoomGain.levelUp`).

## Don'ts
- Don't animate on every render; animate on a state change (mount, a key, a counter).
- Don't put test-visible or aria state behind animation. Keep labels and `data-*` logic attributes instant;
  expose the *visual* state separately if tests need it (GateToy: `data-out` instant, `data-lamp` visual).
- Don't add exit animations that keep old interactive DOM around (duplicate test ids, double clicks). PageTransition is enter-only on purpose.
- Don't swallow events to skip: `useSkippable` listens passively, the skipping click still does its job.
- Don't use CSS keyframe animations for new motion (existing CSS ones in class art stay); use the primitives so reduced motion is uniform.
- Don't use red flashes for wrong answers: `useShake` + the existing `.verdict.bad` styling is enough.
- Don't exceed the budgets; a widget explanation that needs longer must compress (pulseSchedule `maxTotal`).
- Under rapid input, don't let timers from an old run fire: clear them in the effect cleanup keyed by the run (see GateToy).

## Testing recipes (Playwright, see `tests/e2e/motion.spec.ts`)

Motion runs (WAAPI primitives and Motion both create Web Animations; check right after the trigger, no sleeps):
```ts
const anims = await page.evaluate(sel => Array.from(document.querySelectorAll(sel)).flatMap(el =>
  el.getAnimations({ subtree: true }).filter(a => a.playState === 'running')
    .map(a => (a.effect as KeyframeEffect).getKeyframes().map(k => k.transform))), '[data-testid="solve-star"]')
expect(anims.length).toBeGreaterThan(0)
```
Order of a sequence: sample in one `page.evaluate` with a rAF loop and return what was seen first (GateToy test).
Expose phase as data: `data-phase="playing|done|final"`, `data-run`, `data-lamp`, and assert with web-first `toHaveAttribute`.

Reduced motion (use the project's storage state, don't create bare contexts — they'd show the RPG popups):
```ts
test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('final state at once', async ({ page }) => { /* trigger, then assert the final state and no transform keyframes */ })
})
```
Input during animation: trigger, then immediately click/type the next thing and assert its effect (celebration: click "next room").
Rapid input: click N times with no waits, assert the logic state at once and the visual state within the budget.
Waiting: always web-first (`toHaveText`, `toHaveAttribute`, `expect.poll`), never `waitForTimeout` (frame-strip screenshots excepted).
Visible numbers count (header coins hold during a celebration): assert with `toHaveText` (retries), or read the aria-label for the instant truth.
Unit tests: keep timing math pure and test it; SSR-render (`renderToStaticMarkup`) shows the static/initial state only.
Dev/StrictMode: the e2e projects run the production build, so double-effect bugs are invisible there; `motion-dev.spec.ts` starts
`npx vite` itself (port `E2E_PORT + 2`) and runs the celebration under StrictMode. Add your primitive's lifecycle there if it holds state.
Main-chunk guard: `tests/ui/motionChunks.test.ts` (vitest) fails if a main-chunk file reaches Motion's runtime or an m-based primitive.
Frames for review: `SHOTS=1 npx playwright test motion.spec.ts -g frames` writes 4-frame strips to `.superpowers/sdd/2026-11-29-motion/`.

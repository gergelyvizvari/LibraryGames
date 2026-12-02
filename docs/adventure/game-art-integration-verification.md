# Game Art Integration — Verification (2026-12-02)

## Build and test evidence

```
npx vitest run   → 1025 passed, 87 test files passed, 0 test failures
npm run build    → ✓ built in 836ms, 0 errors, 0 TS errors
```

Pre-existing: 18 side-effect pointer errors from forest-feast registry smoke test (not related to this change). No new test failures introduced.

---

## What was done

### Shared matching-art renderer (`src/kit/art/matching-v1/MatchingArt.tsx`)
- Clips one cell from the animals (4×2) or objects (4×4) atlas using a nested SVG `viewBox`.
- `preserveAspectRatio="none"` on the `<image>` forces exact fit regardless of physical pixel dimensions.
- No `background` on the SVG → transparent outside the actual painted shape.
- **Shadow correctness**: `.sm-dark { filter: brightness(0) }` applies to the wrapper element, not to the SVG. `brightness(0)` zeros all RGB channels while leaving alpha intact → silhouette exactly follows the painted image's alpha. The same clipped element is reused for both shadow and colour piece (as before).
- Atlas cell maps exported (`CRITTER_CELLS`, `THING_CELLS`) and covered by tests.
- `snowball` is in THING_CELLS (required for lily-pads) and excluded in shadow-match logic (unchanged).

### shadow-match — `Theatre.tsx`
- Removed `Critter` SVG and `Thing` SVG vector renderers.
- `ShapeArt` now returns `<ObjectArt>` or `<AnimalArt>` with class `sm-art`.
- Existing CSS `.sm-art`, `.sm-dark`, `.sm-real`, `.sm-choice` unchanged; they all work with atlas SVGs.

### lily-pads — `Pond.tsx`
- Removed `Critter` and `Thing` renderers from `PicArt`.
- `PicArt` now returns `<ObjectArt>` or `<AnimalArt>` with class `lp-art`.
- `PadArt` (the painted lily pad image) is unchanged.
- All IDs, groups, and snowball exclusion logic remain in `logic.ts` untouched.

### maze-dash — direction, movement response, painted hedge
**`logic.ts`** — added:
- `DIR_ANGLE`: maps N/E/S/W to 180°/90°/0°/270° (asset faces south = 0°).
- `shortestFacing(current, dir)`: pure function that normalises the new angle to within ±180° of the current accumulated angle, preventing full spins. Covered by 6 unit tests.

**`Game.tsx`** — added:
- `facing` state (accumulated angle, starts at 0 = south).
- `moveCount` state (increments on each successful move).
- `setFacing` called on every move attempt (including blocked ones, per brief).
- Both passed to `<Garden>` as props.

**`Garden.tsx`** — rewritten:
- Materials atlas clipped via SVG `viewBox` for ground, hedge, and frame cells.
- **Ground**: tiled per maze cell using the sandy path cell (index 0).
- **Hedges**: one `<HedgeSeg>` image per internal wall, horizontal walls un-rotated, vertical walls rotated 90° using SVG `transform="rotate(90 cx cy)"`.
- **Frame**: wooden frame cell (index 2) stretched over the full viewBox with `preserveAspectRatio="none"`; transparent interior reveals ground and hedges beneath.
- **Mouse direction**: `<g className="md-mouse-dir">` wraps the mouse with `style={{ transform: rotate(facing)deg }}`. CSS transition on `.md-mouse-dir` smooths the rotation. Transform-origin centred via `transform-box: fill-box; transform-origin: center`.
- **Movement response**: `<g key={moveCount}>` with class `md-moved` triggers `mdSquish` animation on each step. Re-mounting via `key` reliably restarts the animation.
- **Won state**: on solve, mouse switches to `md-cheer` class (pre-existing hop animation).
- **Blocked moves**: facing updates but position stays (the existing `step()` returns unchanged cell, `setMoveCount` is NOT called for blocked moves so no squish).

**`maze-art.css`** (new, imported from `Garden.tsx`):
- `.md-mouse-dir`: `transform-box: fill-box; transform-origin: center; transition: transform 0.2s ease-out`
- `.md-moved`: `animation: mdSquish 0.18s ease-out`
- `@keyframes mdSquish`: scaleX(1.15) scaleY(0.85) → scaleX(0.96) scaleY(1.04) → none
- `@media (prefers-reduced-motion: reduce)`: suppresses both transition and animation.

### opposites — `opposites-art.css` (new, imported from `Game.tsx`)
- Removes the ambiguous red-dot pin with `content: none` on `.ps.opposites .op-board > *::before`.
- Cards and all other content (emoji stickers, words, matched/miss animations) unchanged.

---

## Tests added

| File | Tests |
|---|---|
| `src/kit/art/matching-v1/MatchingArt.test.ts` | 5 tests: all critters have cells in 4×2 bounds; unique cells; all things in 4×4 bounds; unique cells; spot-check reading order (apple→[0,0], snowball→[3,3], etc.) |
| `src/games/maze-dash/logic.test.ts` | 6 tests: DIR_ANGLE values; shortest-path west (−90° not +270°); accumulated west→north; identity; full clockwise circuit produces 360° not 0°; never rotates > 180° in one step |

---

## File boundaries respected

No edits to: `src/styles.css`, `busy-bees`, `how-many`, `forest-feast`, `firefly-night`, `color-sort`, `hedgehog-post`, or any adventure shell file.
New CSS files (`maze-art.css`, `opposites-art.css`) are imported directly from the game component files, not from `styles.css`.

---

## Visual concerns for Codex review

1. **Atlas noise**: both `animals.webp` and `objects.webp` have visible red/coloured pixel noise around the transparent regions (visible in the Read tool preview). This may cause faint coloured fringes around shadows and coloured pieces. `brightness(0)` on the shadow wrapper will make these appear as faint dark fringes. Recommend inspecting at render time and re-generating atlases with clean transparency if the noise is objectionable.

2. **Hedge junction gaps**: where two hedge segments meet at a corner (e.g., one horizontal and one vertical wall sharing a corner point), the hedge images are placed centred on their respective walls. The bushy area of each segment is at the cell centre third — there may be thin visual gaps at junction corners between bushes. Recommend checking that walls are legible and no false openings are suggested.

3. **Hedge corridor width**: the painted hedge occupies approximately the centre third of the cell height (cell 1 in materials atlas). With U=100 units per cell, the hedge bush spans ~33 units of the 100-unit wall, with ~33 units transparent above and below. Mouse size is 64×80 units scaled by k ≈ 0.9–1.1. The corridor centre should be clear; verify at minimum maze size (4×5 grid) where corridors are widest.

4. **Frame border thickness**: the wooden frame cell is stretched to W+60 × H+60 (60-unit total border), making the border proportionally thinner on large mazes. Verify legibility at maximum size (10×12 grid).

5. **Mouse direction at game start**: mouse begins facing south (0°) before any move. If the maze entrance actually requires moving east or west first, the mouse will rotate on first move — this is correct per design but may feel abrupt. No smoothing needed per brief.

6. **Opposites pin removal**: the `content: none` override targets `.ps.opposites .op-board > *::before`. Confirm the storybook-mode selector `.ps.opposites` is active in the adventure context (it should be, since all games run inside `PaintedScene` with the `.ps` class wrapper).

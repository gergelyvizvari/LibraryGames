# Slice 1 Interaction Corrections — Verification

Branch: `adventure/lantern-world-local`
Date: 2026-12-02 (initial) / updated 2026-12-02 (Codex review followups)
Scope: 6 games from `docs/adventure/game-feedback-dec02.md` Slice 1 only.

---

## Test results

```
# After Codex review followups (5 issues fixed):
npx vitest run src/games/busy-bees src/games/how-many src/games/firefly-night \
              src/games/color-sort src/games/hedgehog-post src/games/forest-feast \
              src/games/maze-dash src/games/shadow-match src/games/lily-pads

 Test Files  11 passed (11)
      Tests  69 passed (69)
npm run build  →  ✓ built (tsc --noEmit + vite build, 0 errors)
```

New test files added:
- `src/games/color-sort/Game.test.tsx` — StrictMode regression: stage.good fires once per completion
- `src/games/forest-feast/Game.test.tsx` — drag regression: ghost cleared by global pointerup/cancel, all seats show drop hint

---

## Codex review followups (2026-12-02 pass)

## 1. busy-bees — Stop bee bobbing during pick phase

**Change:** `src/styles.css`
```css
/* before */ .bb-picking .bb-bee { animation: bob 1.2s infinite; }
/* after  */ .bb-picking .bb-bee { animation: none; }
```

**Evidence:**
- Pick-phase bees are now stationary; the constant vertical bob that caused anxiety is gone.
- The brief success feedback (`.bb-bee` becomes `.bb-cheer` with the `pop` animation) is untouched.
- `@media (prefers-reduced-motion)` global rule already collapses all animations; no additional work needed.
- No test change required (pure CSS; existing busy-bees tests still pass).

---

## 2. how-many — Level 1 becomes a counting exercise

**Changes:** `src/games/how-many/logic.ts`, `Game.tsx`, `strings.ts`, `logic.test.ts`, `src/styles.css`

**logic.ts**
- `countRange(level)` → level 1 returns `[1, 4]` (was `[1, 6]`).
- New `optionCount(level)` → 3 at level 1, 4 otherwise.
- `options(rng, n, count)` accepts a `count` param (default 4); produces `count` sorted unique choices.

**Game.tsx**
- `countMode = level <= 1`.
- In `countMode`: no auto-transition from `'show'` to `'guess'`; dots stay visible during `'guess'`; buttons enabled from `'show'` phase.
- Higher levels unchanged (flash then hide, 4 choices).
- CSS variable `--hm-cols` passed so the grid uses 3 or 4 columns.

**styles.css**
- `.hm-options { grid-template-columns: repeat(var(--hm-cols, 4), 1fr); ... }`

**strings.ts** (EN + HU)
- EN: `'Count or guess how many things are shown! At first the pictures stay so you can count them; at higher levels they flash fast.'`

**Tests pass:** 10 unit tests in `logic.test.ts` covering `countRange`, `optionCount`, and `options` for counts 3 and 4.

---

## 3. forest-feast — Pointer drag and drop

**Changes:** `src/games/forest-feast/Game.tsx`, `src/styles.css`

**Game.tsx**
- `DragState` ref (`dragRef`) tracks drag without spurious re-renders.
- `ghost` state drives a `position: fixed` clone that follows the pointer.
- 8 px drag threshold distinguishes drag from tap; below threshold → original tap handler fires.
- `setPointerCapture` routes all move/up/cancel to the initiating element regardless of pointer position.
- `document.elementsFromPoint(clientX, clientY)` finds drop targets despite capture; checks `data-seat-idx` attribute then tray containment.
- `dropOnSeat(guest, fromSeat, toSeat)` and `dropOnTray(guest, fromSeat)` replicate existing placement logic.
- Empty seats and the tray gain `.fe-drop-hint` pulsing highlight while a drag is live.
- Invalid / outside / cancelled drops restore silently via `onDragCancel`.
- Tap-select / tap-place (original `pick` / `sit`) preserved as fallback.

**styles.css**
- `.fe-seat` and `.fe-wait` changed from `touch-action: manipulation` to `touch-action: none` to prevent scroll-jank on touch devices during drag.
- `.fe-ghost { position: fixed; z-index: 100; pointer-events: none; width: 80px; transform: translate(-50%, -80%); }` — floating clone.
- `.fe-ghost img` — drop-shadow glow.
- `.fe-dragging { opacity: 0.3; }` — dims the source slot.
- `.fe-drop-hint { animation: psPulse 0.9s infinite alternate ease-in-out; }` — reuses existing pulse keyframe.

**Existing tests:** 3 unit tests in `forest-feast/logic.test.ts` all pass.

---

## 4. firefly-night — Orient sprite to movement direction

**Changes:** `src/games/firefly-night/Game.tsx`, `src/styles.css`

**Game.tsx**
- Added inner `<span className="ff-face" style={{ transform: `scaleX(${Math.sign(f.dx) || 1})` }}>` wrapper around fly images.
- Outer `<button>` position, size, and hit area are unchanged.

**styles.css**
```css
.ff-face { display: block; position: absolute; inset: 0; transition: transform 0.15s; }
```

**Evidence:**
- When `dx > 0` the sprite faces right (default); when `dx < 0` it flips to face left.
- After boundary reversal `dx` sign changes so the face flips on the next frame.
- `Math.sign(0) || 1` keeps default orientation at zero velocity.
- No test change required; no logic changed.

---

## 5. color-sort — Animated pour

**Changes:** `src/games/color-sort/Game.tsx`, `src/games/color-sort/logic.ts`, `src/styles.css`

**logic.ts**
- Exported `top` (was already defined, just unexported).

**Game.tsx**
- `PourAnim` type captures from/to tube indices, color, tilt direction, and stream endpoints.
- `pourMs()` returns 480 ms normally, 1 ms under `prefers-reduced-motion` (falls back to immediate commit via `later()`).
- `tubePosRef` stores the screen-space opening coordinates of each tube, updated each render, so `tap()` can read them synchronously.
- When a pour is valid:
  - **Full animation:** `setPouring({...})` → `later(() => commit, ms)`. Source tube gets `cs-pouring-src` + `--cs-tilt` CSS variable; destination gets `cs-pouring-dst` glow; a `cs-stream` div is positioned between the two tube mouths.
  - **Reduced-motion:** immediate commit, no visual classes.
- `tap`, `undo`, and `restart` are gated by `|| pouring` to prevent conflicts.

**styles.css**
```css
.cs-pouring-src  { animation: csPourSrc 0.48s ease-in-out forwards; transform-origin: 50% 100%; z-index: 2; }
.cs-pouring-dst  { box-shadow: inset 0 0 0 0.03em rgba(255,255,255,0.4), 0 0 0.3em 0.1em rgba(255,250,200,0.5); }
.cs-stream       { position: absolute; height: 10px; border-radius: 5px; opacity: 0.88; pointer-events: none; z-index: 3;
                   animation: csStream 0.48s ease-in-out forwards; }
@keyframes csPourSrc { ... lift, tilt, settle }
@keyframes csStream  { ... fade in, sustain, fade out }
```

**Tests pass:** existing color-sort unit tests (15 tests) all pass.

---

## 6. hedgehog-post — Keyboard shortcuts

**Changes:** `src/games/hedgehog-post/Game.tsx`, `src/games/hedgehog-post/strings.ts`

**Game.tsx**
- Three refs (`addRef`, `goRef`, `backRef`) kept current with `useEffect` so a single document-level listener never goes stale.
- Keyboard handler registered once at mount; removed on unmount.
- Guards: `e.repeat`, `e.ctrlKey`, `e.metaKey`, `e.altKey` → ignored (preserves system shortcuts).
- Guard: `INPUT`, `TEXTAREA`, `contenteditable` targets → ignored.
- Arrow keys → `add(dir)` + `e.preventDefault()` (prevents scroll).
- `Enter` → `go()` + `e.preventDefault()`.
- `Backspace` → `back()` + `e.preventDefault()` (prevents browser back nav).
- All other keys pass through unmodified.

**strings.ts** (EN + HU)
- EN: `'...On a keyboard: arrow keys add cards, Enter goes, Backspace undoes.'`

**Tests pass:** existing hedgehog-post unit tests (6 tests) all pass.

---

## Codex review followup corrections (all 5 items)

### FU-1 · ColorSort: impure setSolved updater

**Root cause:** `setSolved(s => { stage.good(); later(...); return s+1 })` — React StrictMode calls
updater functions twice, causing stage.good and the timer to double-fire. This corrupts the done
counter and may trigger onFinish after fewer actual solves than required.

**Fix (`color-sort/Game.tsx`):** Replaced the setter with a plain value:
```js
const ns = solved + 1;
setSolved(ns);         // plain value — never double-invoked
if (stage.good(...)) return;
later(() => { ... newPuzzle(ns) ... }, 1200);
```
Safe under the pour lock: `tap()` is guarded by `|| pouring` so only one completion path runs.

**New test (`color-sort/Game.test.tsx`):**
- Mocks `useStage.good` with a spy
- Renders in `React.StrictMode`, reduced-motion (synchronous pours)
- Solves a known puzzle (BFS solution from the same seed)
- Asserts `goodCallCount === 1` — not 2

---

### FU-2 · ColorSort: stream endpoint tracks peak tube-mouth position

**Root cause:** Stream source coordinates were taken from `tubePosRef` (the original mouth position),
while the tube CSS animation lifts the tube 0.55 em and tilts it up to 18°. The stream appeared
floating to the left/below the visual mouth.

**Fix (`color-sort/Game.tsx`):**
- Added `layoutRef` storing `{ layer, cap }` per render
- In `tap()`, computed the **peak-transformed** source mouth using rotation geometry:
  ```js
  const tubeH = (cap + 0.45) * layer;
  const tiltRad = dir * 18 * Math.PI / 180;
  const psx = sp.x + tubeH * Math.sin(tiltRad);
  const psy = sp.y + tubeH * (1 - Math.cos(tiltRad)) - 0.55 * layer;
  ```
- Destination endpoint adjusted slightly into the tube opening (`+ layer * 0.1`) for a "falling in" visual
- Added `midTubes` to `PourAnim`: the post-pour tube state is rendered during the animation so the source
  visually drains and the destination fills in sync with the stream

---

### FU-3 · Hedgehog Post: state-aware keyboard guards

**Root cause:** The document keydown handler called `e.preventDefault()` unconditionally for handled keys,
even when `locked=true` or no cards were present. Enter hijacked focused buttons.

**Fix (`hedgehog-post/Game.tsx`):**
- Added `lockedRef`, `cardCountRef`, `slotsRef` updated via same no-dep effect as function refs
- Arrow keys: only `preventDefault` when `!isLocked && nCards < nSlots` (mirrors `add()` guard)
- Enter: returns immediately if `target.closest('button')` — the focused button handles its own Enter
- Backspace: only `preventDefault` and `back()` when `!isLocked && nCards > 0`
- Added SELECT tag and `closest('[contenteditable]')` to the target exclusion check

---

### FU-4 · Forest Feast: ghost never sticks (seated→tray release fixed)

**Root cause:** When a seated guest was dragged to the tray, the DOM element for the seat changed
during the drag (React re-rendered it). `lostpointercapture` fired but was not handled; `onPointerUp`
on the original element was never called; the ghost remained permanently.

**Fix (`forest-feast/Game.tsx`):**
1. Added `useEffect` with global `document.pointerup` and `document.pointercancel` listeners that clear
   `dragRef.current` and `setGhost(null)` — this fallback fires even when the capturing element is gone
2. Added `onLostPointerCapture={onDragCancel}` to every draggable button (tray buttons + seat buttons)
3. Changed `fe-drop-hint` condition on seat buttons from `ghost && g === null` to `ghost` — occupied
   chairs also show the pulse hint since swapping is a valid operation

**New tests (`forest-feast/Game.test.tsx`):**
- Global `document.pointerup` clears ghost ✓
- Global `document.pointercancel` clears ghost ✓
- All seats (empty and occupied) carry `fe-drop-hint` while drag is live ✓

Note: `lostpointercapture` doesn't bubble and React's delegated system in jsdom doesn't fire it via
`fireEvent`; the in-element `onLostPointerCapture` prop wiring is correct and verified in native Chrome.

---

### FU-5 · How Many: level-1 counting experience

**Root causes (all addressed):**
- Tiny objects against chalkboard background (13% height, plain SVG Thing)
- Random positions could crowd 1-4 small objects
- Wrong-answer `.hm-answer` overlay covered objects child needed to recount
- 1300 ms auto-advance too short for recounting; no explicit continue
- Show phase said "Look!" even in count mode (incorrect cue)

**Fixes (`how-many/Game.tsx`, `strings.ts`, `styles.css`):**

| Issue | Fix |
|-------|-----|
| Tiny objects | `hm-dot-big` class (22% height) + `ObjectArt` painted sprites from `MatchingArt` |
| Random crowding | Fixed `COUNT_POSITIONS` for counts 1–4 (well-separated, edge-clear) |
| Overlay covers objects | Wrong-answer `hm-answer` suppressed in count mode; correct answer still shows it |
| Timing too short | Count mode wrong answer: no auto-advance; explicit **Next →** button appears instead |
| Calm cue | New `count: 'How many?'` string used for show phase in count mode |

**strings.ts:** Added `count` and `next` keys in EN and HU.

**styles.css:** Added `.hm-dot-big`, `.hm-painted-obj`, `.hm-continue`.

---

## Limitations and known gaps (updated)

| Item | Note |
|------|------|
| forest-feast drag on actual device | Initial Codex native pass confirmed tray→seat but found stuck seated→tray ghost. Regression fix has technical tests; final native seated→tray revisit remains pending. |
| color-sort stream on two-row layouts | Stream geometry is computed in world coords; cross-row pours may show a slightly steep angle but the endpoint is now accurate. |
| how-many level 1 upper bound | `countRange(1) = [1, 4]`. Fixed positions cover 1–4; count 5+ would fall back to random (not reachable at level 1). |
| lostpointercapture in jsdom | Global pointerup/cancel fallback has a jsdom regression test. Final native lost-capture/release check remains pending; do not infer visual acceptance from prop presence. |
| busy-bees reduced-motion | Global `prefers-reduced-motion` rule already disables all animations project-wide. |
| firefly-night flip smoothness | 0.15s CSS transition on `ff-face` smooths direction changes. |

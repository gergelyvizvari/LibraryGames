# Explorer Valley — Final Acceptance Evidence

Three production gaps closed. `npm run build` ✓, focused tests 85/85 ✓.

---

## Gap 1: App.tsx expedition Back saves valley nav

**Problem.** `onHome` for expedition only called `go('/explore')`; it did not save `station+game` on BACK, so returning after a fresh/unfinished expedition lost the selection.

**Fix.** `App.tsx:82–87` — `onHome` for expedition now calls `saveValleyNav({ station: stationOfGame(game.meta.id), game: game.meta.id })` before navigating. `onDone` already saved; both paths now identical.

**Tests** (`src/shell/App.test.tsx`, 9 tests):
- Direct `/expedition/puppy-spots` Back → `loadValleyNav()` returns `{ station: 'camp', game: 'puppy-spots' }`, hash → `#/explore`
- Direct `/expedition/blind-map` Back → station `atlas` restored
- Pre-existing nav overwritten by new Back
- `onDone` saves lookout+capital-match without navigating
- `/expedition/unknown-game` → `ExplorerValley` rendered (not GameFrame)
- `/expedition/hedgehog-post` (forest game, not valley) → `ExplorerValley`
- `/expedition/` (empty id) → `ExplorerValley`
- Valid `/expedition/flag-friends` → `GameFrame`, not ExplorerValley
- `#/explore` → `ExplorerValley`

---

## Gap 2: Fox routing — `activeWaypointIdx` never read; rapid reselect cut through grass

**Problem.** `foxTarget = selectedStation` wired the walk `useEffect` directly to selection state. Any new tap cancelled the in-progress walk, snapshot CSS mid-grass position, and rebuilt from that illegal point.  `activeWaypointIdx` was assigned but never consumed.

**Fix.** `ExplorerValley.tsx:133–155` — decoupled `walkTarget` state from `selectedStation`:
- `latestTargetRef` always tracks the user's latest choice (synchronous update in a `useEffect` on `selectedStation`)
- `walkTarget` state only updates when no walk is in progress (checked via `walkTimer.current === undefined`)
- Walk effect watches `walkTarget`, not `selectedStation`; cleanup only fires when `walkTarget` actually changes (i.e. when safe)
- Walk completion checks `latestTargetRef.current !== to` and calls `setWalkTarget(latestTargetRef.current)` to chain legal route from the arrived station to the latest selection
- Camera `useLayoutEffect` unchanged — still follows `foxPos.x` while walking, frames `selectedStation` midpoint on arrival

**Tests** (`src/shell/adventure/ExplorerValley.test.tsx`, 4 new tests in "fox walk" describe):
- Select atlas then immediately camp → after 8 s fake-time, Puppy camp nav is active
- Select atlas → travels → lookout in rapid succession → Mountain lookout active
- Reselect same station (atlas twice) → Globe house stays active, no redundant walk
- Pre-select atlas then immediately lookout → Mountain lookout active after 8 s

---

## Gap 3: Forest region buttons in top bar

**Problem.** `ev-region-tabs` was inline inside `adv-top` alongside Back/progress/Tools, overflowing the top row at 390×844 EN/HU.

**Fix.**
- `AdventureMap.tsx:523–533` — extracted `ev-region-tabs` out of `adv-top` into a new `<div className="adv-region-strip">` element immediately below the top bar. When `onRegion` is undefined (dev harness, existing tests), no strip rendered — original forest is preserved.
- `ExplorerValley.tsx:318` — valley's region div changed from `className="adv-top"` with inline overrides to `className="adv-region-strip"`.
- `explorer-valley.css` — added `.adv-region-strip` (flex, justify-center, min-height 52 px, dark bg) and `.ev-valley .adv-region-strip` variant for valley palette. The strip is a separate flex row; Back/progress/Tools in `adv-top` and painting/note/station nav below are unaffected. `ev-region-btn` min-height 44 px preserved; valley has its own existing station nav strip (min-height 44 px) untouched.

---

## Test run

```
npx vitest run src/shell/App.test.tsx src/shell/adventure/ExplorerValley.test.tsx src/shell/adventure/AdventureMap.test.tsx
Test Files  3 passed (3)
Tests       85 passed (85)
```

```
npm run build
✓ built in 790ms
```

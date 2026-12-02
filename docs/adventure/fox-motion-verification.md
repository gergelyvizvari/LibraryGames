# Fox Motion Polish — Implementation Verification

Generated: 2026-12-02 by Claude Code. Second pass: overview controller fixes.

## Test and build results

```
npx vitest run src/shell/adventure → 2 test files, 103 tests passed, 0 failed
npm run typecheck                  → clean, no errors
npm run build                      → ✓ built, no type errors
```

## Corrections implemented — visit level (LocationVisit)

### 1. Duration mismatch resolved

**Problem**: JS timers used 450ms/700ms while FoxGuide CSS transition defaulted to 1100ms. Walking animation ended before transition, or second leg started before first arrived.

**Fix**: Single `VISIT_STEP_MS = 450` constant in LocationVisit used for both JS `setTimeout` calls and passed as `stepMs` prop to FoxGuide. CSS transition duration now reads `0.45s`, matching exactly.

### 2. Interrupted position from rendered DOM

**Problem**: `foxPosRef.current` stored the last CSS target, not the actual mid-transition rendered position. Interrupting a walk started the new walk from the wrong point.

**Fix**: Added `readRenderedPos()` callback that queries `.adv-guide-anchor` via `getComputedStyle` to read the actual `left`/`top` percentages during a transition. Called only when a timer was in-flight (`foxTimer.current !== undefined`); otherwise uses the settled ref.

### 3. from===to short-circuit with pending walks

**Problem**: `target === cur` early return could skip when a previous walk was interrupted mid-transition, leaving the fox visually stranded.

**Fix**: Always cancel timers and read rendered position first. If target matches the actual position, still set state to ensure the fox snaps to the correct point and walking stops cleanly.

### 4. Reduced-motion facing order

**Problem**: `setFoxFlipped(target.x < cur.x)` was correct but positioned after the ref overwrite pattern could confuse the read.

**Fix**: Facing is now explicitly computed before `foxPosRef.current` is overwritten, so the direction comparison always uses the true previous position.

### 5. Flip vs breath/hop animation layer separation

**Problem**: Inline `transform: scaleX(-1)` on the button competed with `@keyframes advFoxBreath` and `advFoxHop` which also set `transform`. CSS could override facing direction during animation.

**Fix**: Added inner `<span className="adv-guide-flip">` wrapper that carries `scaleX(-1)` via inline style. The button now only carries breath/hop class animations. The flip wrapper's transform is independent and never overwritten by keyframes.

## Corrections implemented — overview level (AdventureMap world fox)

### 6. Overview from===to: cancel timers before early return

**Problem**: `from === to` returned immediately at line 165 without first cancelling in-flight walk timers. A pending walk's setTimeout could fire after the early return, leaving stale walking state.

**Fix**: Timer cancellation (`clearTimeout` + set to `undefined`) and rendered-position read now happen before the `from === to` check. The early return only fires after all in-flight state is properly cleaned up.

### 7. Overview interrupted position from rendered DOM

**Problem**: `foxVisualPos.current` stored the last step target, not the actual rendered mid-transition position. Interrupting an overview walk started the new walk from wherever the previous step was heading, not where the fox visually was.

**Fix**: Added `readOverviewFoxPos()` callback that queries `.adv-world .adv-guide-anchor` via `getComputedStyle` for actual `left`/`top`/`height` percentages. Called when `walkTimer.current !== undefined` (walk in-flight). Falls back to ref when overview is unmounted. `walkTimer.current` is set to `undefined` after every timer completes, so the in-flight check is accurate.

### 8. Overview reduced-motion facing

**Problem**: Code set `foxVisualPos.current = pos` then computed `dstLoc.fox.x < foxVisualPos.current.x` — but `foxVisualPos.current` was just overwritten to `pos` (which IS `dstLoc.fox`), so the comparison was always `x < x` → always false → fox never faced left on reduced-motion snaps.

**Fix**: Facing direction is now computed from `foxVisualPos.current.x` (the prior position) before the ref is overwritten. The pattern is: read `prevX`, then set `setFoxFlipped(pos.x < prevX)`, then overwrite the ref.

## New tests (7)

Visit-level (4):
1. **Fox reaches target after VISIT_STEP_MS** — fake timers, clicks suggested prop, advances 500ms with `act()`, verifies transition becomes `'none'`
2. **Rapid reselection cancels cleanly** — clicks one prop, advances 100ms, clicks another, flushes 2000ms, verifies no stale walking state
3. **Flip wrapper independent of breath** — verifies `.adv-guide-flip` span exists inside button, button has `adv-guide-breath`, flip span does not
4. **CSS transition matches stepMs** — clicks prop, verifies anchor transition contains `0.45s`

Overview-level (3):
5. **Overview walk completes on flush** — enters village via Go, returns to world, flushes 5s of timers, no throw or stale state
6. **Overview from===to cancels without stale walking** — renders at world with fresh chapter (foxTarget = village = foxAtRef), verifies fox is not walking
7. **Overview reduced-motion facing from prior position** — mocks `matchMedia` to return `matches: true`, renders with completed village (suggestion shifts to market), verifies fox snaps without walking transition

## Files changed

| File | Change |
|------|--------|
| `src/shell/adventure/FoxGuide.tsx` | Added `.adv-guide-flip` inner span; removed inline `transform` from button |
| `src/shell/adventure/AdventureMap.tsx` | Visit: `VISIT_STEP_MS` constant, `readRenderedPos()`, rewrote walk effect. Overview: `readOverviewFoxPos()`, cancel-before-return, facing-before-overwrite, `walkTimer.current = undefined` on completion |
| `src/shell/adventure/AdventureMap.test.tsx` | 7 new motion tests (4 visit, 3 overview) |

## Genuine limitations

- `readRenderedPos` / `readOverviewFoxPos` return the ref fallback in jsdom (no layout engine), so interrupted-position DOM reading is exercised only in real browsers — Codex owns that visual check
- Visit waypoint legs all use the same `VISIT_STEP_MS` per leg; variable-length legs would need distance-based timing
- Overview `readOverviewFoxPos` reads from `.adv-world .adv-guide-anchor` which is only mounted when `view === 'world'`; falls back to ref if unmounted
- Reduced-motion test mocks `matchMedia` globally; it verifies the fox snaps without transition but cannot prove facing direction in jsdom (no visual output)

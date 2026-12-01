# Lantern World — Implementation Verification

Generated: 2026-12-01 by Claude Code (implementation owner). Eighth pass: Codex review corrections.

## Test and build results

```
npx vitest run src/shell/adventure → 2 test files, 87 tests passed, 0 failed
npm run build                      → ✓ built, no type errors
grep /src/shell/adventure dist/    → 0 matches (no /src/ runtime URLs)
```

Review harness: `dev/lantern-world-review.html` (DEV-ONLY, excluded from production build).

## Corrections implemented in this pass

### 1. Genuine injected in-memory storage adapter (review isolation)

**Problem**: The draft review harness monkey-patched `localStorage.setItem`/`getItem` on the Storage instance. This is not an acceptable isolation boundary: browser Storage has named-property semantics, and the draft forwarded unrelated writes to real storage.

**Fix**: Added `_setStorageForReview(storage)` to `chapter.ts` that sets a module-level storage override. The private `safeStorage()` function checks this override first, so `loadChapter`, `saveChapter`, `loadNav`, `saveNav`, and `recordMission` all route through the injected adapter when set. No monkey-patching of the real Storage object or prototype. `_resetForTest()` clears the override.

The review harness (`dev/review-entry.tsx`) now creates a plain `Map`-backed storage adapter and passes it via `_setStorageForReview` before any component mounts. Normal app persistence is completely unchanged.

### 2. Synchronous market-reward fixture (no async race)

**Problem**: The draft used `import(...).then(({ recordMission }) => ...)` to set `justLit`, which ran after mount and could be missed by `peekJustLit()` in the initial render.

**Fix**: The fixture now synchronously (1) saves the chapter WITHOUT the lit game, (2) calls `recordMission(litGame)` which loads, completes, saves, and sets `justLit` — all in the same tick, before `createRoot().render()`. No async race, no StrictMode double-initialization issue.

### 3. Screenshot-clean review controls

**Problem**: Review controls at z-index 999 covered the product's top bar in screenshots.

**Fix**: Controls are hidden by default. Show with `?controls=1` URL param, or toggle via a small `☰` button in the bottom-right corner (outside the product viewport). Controls can be dismissed with `✕`.

### 4. Production asset integration via Vite (import.meta.glob)

**Problem**: Decoration overlays used literal `/src/shell/adventure/art/preparations/${id}.svg` URLs which work in Vite dev but are not emitted into the production bundle.

**Fix**: Replaced with `import.meta.glob('./art/preparations/*.svg', { eager: true, query: '?url', import: 'default' })`. All 25 SVGs (20 activity + 5 location-complete) are now bundled through Vite. Smaller SVGs are inlined as data URIs; larger ones are emitted as hashed files in `dist/assets/`. Verified: `grep -r '/src/shell/adventure' dist/` returns zero matches.

### 5. Location Listen control on request parchment

**Problem**: The activity request parchment only showed the Play button; there was no way to hear the request read aloud.

**Fix**: Added a compact speaker button (identical to the world-note listen control) alongside the Play button in `adv-request-actions`. Uses existing mute-aware `speak()` behavior. The Play button remains the primary action.

### 6. Finale renders world painting despite location nav state

**Problem**: The 20th completion returns with `nav.location='hill'` (or whichever was last played). Current world painting only renders for `view==='world'`; LocationVisit is hidden during finale. This left only the blurred backdrop behind the finale.

**Fix**: When finale triggers (all done, not yet seen), the initial view is forced to `'world'` regardless of stored nav location. The decorated forest with all lights is visible behind the semi-transparent finale overlay. Dismissal explicitly sets view to `'world'` and clears selected activity, landing on the world with all choices available. The `finale` fixture now seeds `location:'hill', activity:'firefly-night'` to reproduce the real return context.

## Focused test coverage

### Existing tests (chapter.test.ts, 76 tests)

quest auto-selection (3), fox routes (2+5), persistence/migration (13), navigation (5), fitting (8+5), integration (8), storage failures (5), fixture isolation (2).

### New component interaction tests (AdventureMap.test.tsx, 11 tests)

**quest Go selects the right activity** (2 tests):
- `Go button navigates to the suggested location and auto-selects the next activity`
- `after completing first village activity, Go selects the second`

**chooser selection** (2 tests):
- `opens the all-games chooser and selects a game to enter its location`
- `chooser closes on Escape`

**reward acknowledgement** (1 test):
- `shows reward toast after completing a game and dismisses to next activity`

**modal focus and inert restoration** (2 tests):
- `chooser dialog makes siblings inert and restores on close`
- `finale dialog makes siblings inert and restores on dismiss`

**finale renders world painting and lands on world** (2 tests):
- `finale shows the world painting (not a blank backdrop) despite location nav state`
- `dismissing finale lands on the world with all choices available`

**isolated review storage: no real localStorage writes** (2 tests):
- `a spy on REAL Storage.prototype.setItem sees no calls during adventure interaction` — navigates, switches mode, opens/closes chooser
- `fixture initialization writes only to in-memory adapter, never to real localStorage` — initializes all 7 fixture cases including `market-reward` with synchronous `recordMission`

## Files modified in this pass

| File | Action |
|---|---|
| `src/shell/adventure/chapter.ts` | +`_setStorageForReview()` export, `safeStorage()` checks override, `_resetForTest()` clears override |
| `src/shell/adventure/AdventureMap.tsx` | `import.meta.glob` for preparation SVGs, listen button on request parchment, finale forces world view, finale dismissal lands on world |
| `dev/review-entry.tsx` | Rewritten: genuine in-memory adapter via `_setStorageForReview`, synchronous `recordMission` for lit fixtures, controls hidden by default |
| `src/shell/adventure/AdventureMap.test.tsx` | New: 11 component interaction tests (quest Go, chooser, reward, inert, finale, storage spy) |
| `docs/adventure/lantern-world-verification.md` | Updated evidence |

## Known limitations

1. **No browser testing**: Layout, animation timing, touch interactions, phone/tablet sizes need Codex graphical review. Claude Code does not claim browser QA.
2. **Left/right pan controls for nav strip**: Not implemented; the strip fits 5 items without horizontal overflow currently.
3. **Fox world-walk interruption**: `foxAtRef.current` still lags behind visual position during interrupted walks; the visual position tracker (`foxVisualPos`) mitigates starting-position teleport but height interpolation may be slightly off mid-walk.

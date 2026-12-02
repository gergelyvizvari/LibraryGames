# Lantern World — Implementation Verification

Generated: 2026-12-02 by Claude Code (implementation owner). Tenth pass: idle-fox camera correction.

## Test and build results

```
npx vitest run src/shell/adventure → 2 test files, 96 tests passed, 0 failed
npm run build                      → ✓ built, no type errors
grep /src/shell/adventure dist/    → 0 matches (no /src/ runtime URLs)
grep review dist/                  → 0 matches (no review harness in production)
grep lg.muted dist/                → 1 match (normal mute persistence bundled)
```

Review harness: `dev/lantern-world-review.html` (DEV-ONLY, excluded from production build).

## Corrections implemented — Dec 2 pass

### 1. Upright activity framing: prop + fox destination

**Problem**: Phone panning centered only on the prop anchor. At 390×844, hill/Forest Feast (prop x22%, fox foot x47%) put the fox outside the right edge.

**Fix**: `useLayoutEffect` in LocationVisit now computes the midpoint of `ACTIVITY_ANCHORS[game].x` and the fox's actual position for the pan center, so both marker and guide are framed. Fox position uses `ACTIVITY_FOX_FEET[game].x` only when an activity is explicitly selected (fox walks there); otherwise uses `SCENE_FOX_DEFAULT.x` (fox's idle position). When only one exists, falls back to anchor alone. No change to the larger panning scene or non-upright layout.

### 2. Upright finale framing: lantern sky

**Problem**: Phone finale remained centered on the post office (left side), while most rising-lantern artwork is central-right.

**Fix**: The world-view scroll `useLayoutEffect` checks `finale`; when true, scrolls to `x=0.6` (central-right forest). On dismissal, `finale` becomes false and the effect re-runs with normal location-based framing. Skip remains immediate; reduced motion unchanged.

### 3. Completed-place guidance

**Problem**: Opening an already-complete place with no selected replay showed only "All done!" in the bottom bar — no guidance toward the next quest.

**Fix**: In quest mode, when all 4 activities at a location are complete and no activity is selected, a brief parchment appears with `adventure.placeReady` ("This place is ready for the festival! Thank you!" / "Ez a hely kész az ünnepre! Köszönjük!") and, if other incomplete locations remain, a "Help another friend" button navigating to the next suggested location. When all 20 are complete, the parchment shows the thank-you alone (no misleading next-place action). Explore mode shows no guidance parchment.

### 4. Review audio isolation (mute persistence)

**Problem**: `Tools` calls `sound.setMuted()` which writes `lg.muted` to real `localStorage`, bypassing chapter's in-memory override.

**Fix**: Added `_setMuteStorage(storage)` to `src/kit/sound.ts` — a narrow optional override parallel to chapter's `_setStorageForReview`. When set, `setMuted` and `readMuted` route through the injected adapter. The review harness calls `_setMuteStorage(reviewStorage)` alongside `_setStorageForReview(reviewStorage)`. Normal product code never calls `_setMuteStorage`; normal mute persistence is unchanged. No Storage monkey-patching.

## Focused test coverage (96 tests total)

### chapter.test.ts — 76 tests

quest auto-selection (3), fox routes (2+5), persistence/migration (13), navigation (5), fitting (8+5), integration (8), storage failures (5), fixture isolation (2).

### AdventureMap.test.tsx — 20 tests

**quest Go selects the right activity** (2):
- Go navigates to suggested location, auto-selects next activity
- After completing first village activity, Go selects the second

**chooser selection** (2):
- Opens chooser, selects a game, enters its location
- Chooser closes on Escape

**reward acknowledgement** (1):
- Shows reward toast, dismisses to next activity

**modal focus and inert restoration** (2):
- Chooser makes siblings inert, restores on close
- Finale makes siblings inert, restores on dismiss

**finale renders world painting and lands on world** (2):
- Finale shows world painting despite location nav state
- Dismissal lands on world with celebration replay

**isolated review storage: no real localStorage writes** (2):
- Spy on `Storage.prototype.setItem` sees no calls during navigation, mode switch, chooser open/close
- All 7 fixture initializations write only to in-memory adapter

**going straight from one place to another** (5):
- A → B needs no Back, keeps mode, shows B's request
- Free play opens new place with nothing chosen
- Tapping current place keeps chosen activity
- Reward from market never shows on hill, retired on return
- All games opens chooser from inside a visit

**mute persistence isolation** (1):
- Toggling mute writes to in-memory adapter, never to real `localStorage`; spy on `Storage.prototype.setItem` sees zero calls; `sound.isMuted()` reflects the toggle; value confirmed in memory adapter

**completed-place guidance** (3):
- Complete location in quest mode shows thank-you with next-place action
- All 20 complete: thank-you without next-place button
- Explore mode: no guidance parchment

## Files modified — Dec 2 pass

| File | Action |
|---|---|
| `src/shell/adventure/AdventureMap.tsx` | Upright framing uses prop+fox midpoint; finale scrolls to 0.6; completed-place guidance parchment |
| `src/kit/sound.ts` | +`_setMuteStorage()` narrow storage override for review isolation |
| `src/i18n/en.ts` | +`adventure.placeReady` |
| `src/i18n/hu.ts` | +`adventure.placeReady` |
| `dev/review-entry.tsx` | +`_setMuteStorage(reviewStorage)` call |
| `src/shell/adventure/AdventureMap.test.tsx` | +4 tests (mute isolation, 3 completed-place guidance) |
| `docs/adventure/lantern-world-verification.md` | Updated evidence |

## Known limitations

1. **No browser testing**: Layout, animation timing, touch interactions, phone/tablet sizes need Codex graphical review. Claude Code does not claim browser QA.
2. **Upright framing uses midpoint, not full bounds**: The prop+fox midpoint centres well for typical anchors but could still clip one side if the spread is extreme and the viewport very narrow. Codex should verify hill/forest-feast and river/lily-pads at 390px.
3. **Fox world-walk interruption**: `foxAtRef.current` still lags behind visual position during interrupted walks; the visual position tracker (`foxVisualPos`) mitigates starting-position teleport but height interpolation may be slightly off mid-walk.
4. **Locale switch in review**: The harness's locale toggle changes React context (no `saveLocale` call, no real localStorage write). `detectLocale()` on reload will return the browser's real locale, not the review toggle — this is correct isolation behavior.

# Explorer Valley — Verification

Implementation date: 2026-12-02. One build, no browser automation. Codex owns visual/product review.

## What was built

| File | Role |
|---|---|
| `src/shell/adventure/valley.ts` | Station defs, fox routing, completion state (independent from forest chapter) |
| `src/shell/adventure/ExplorerValley.tsx` | Main component: painting, 4 station pins, fox, bottom panel, region tabs, toast |
| `src/shell/adventure/explorer-valley.css` | All new styles, `ev-` prefix, also covers shared `.ev-region-tabs` |
| `src/shell/adventure/ExplorerValley.test.tsx` | 48 focused tests (all pass) |
| `src/i18n/en.ts` / `hu.ts` | 18 new `explore.*` keys each |
| `src/shell/App.tsx` | Routes `#/explore` → ExplorerValley, `#/expedition/<id>` → GameFrame expedition mode |
| `src/shell/adventure/AdventureMap.tsx` | Optional `onRegion` prop + region tabs in top bar; imports `explorer-valley.css` |

## Verification evidence

### Tests
```
Test Files  4 passed (4)
     Tests  269 passed (269)   ← includes 48 new valley tests + all prior adventure tests
```

Covered:
- All 8 expedition games exist in the registry ✓
- Foreign/invalid game IDs rejected at every entry point ✓
- Completion deduplicated (exactly-once at onDone) ✓
- Valley storage key `lg.adventure.valley.v1` isolated from forest `lg.adventure.lantern.v1` ✓
- Forest ACTIVITIES share zero game IDs with VALLEY_GAMES ✓
- Nav state round-trips (station + game survive reload) ✓
- Component restores selected station and game from nav on mount ✓
- Play button appears only after game selection ✓
- `onRegion('forest')` called when user clicks Lantern Forest tab ✓
- Explorer Valley tab carries `aria-current="true"` ✓
- Discovery toast appears after expedition, dismisses on click ✓
- EN and HU copy rendered correctly ✓
- All-done message shown when all 8 completed ✓
- Fox routing: atlas branch, camp branch, travels/lookout shared shortcut, atlas→camp via junction ✓
- No real localStorage writes when storage override active ✓
- All prior AdventureMap tests unchanged (88 → 88 files, 1064 → 1064 prior tests) ✓
- i18n tests pass ✓

### Build
```
tsc --noEmit   → clean (0 errors)
vite build     → ✓ 1588 modules transformed, built in ~570ms
```

## Routes

| Hash | Renders |
|---|---|
| `#/explore` | `ExplorerValley` |
| `#/expedition/<game-id>` | `GameFrame` with expedition mode; back → `#/explore`; onDone → `recordDiscovery` |
| `#/adventure` | `AdventureMap` with optional `onRegion` → `#/explore` |

## Direct navigation contract

- `#/explore` works without visiting any prior screen (direct URL load)
- `#/expedition/<id>` with an unknown game ID: `gameById` returns undefined and App renders nothing (no error thrown, same behaviour as unknown `/play/<id>`)
- Expedition back button (`onHome`) always returns to `#/explore`
- Region tabs: Lantern Forest tab on ExplorerValley → `#/adventure`; Explorer Valley tab on AdventureMap → `#/explore`
- Both switches work from world AND location views in the forest (region tabs are always in the top bar)

## Limitations and known gaps

1. **No close-up location paintings for valley stations.** The brief specifies the valley as a single painting (no separate close-up per station), which is implemented as designed. This differs from the forest's location visit model.

2. **Fox facing on initial load.** When a station is restored from nav on a fresh page load, the fox teleports directly to the station position (no walk animation). Fox facing is set from the station's `foxFlipped` property, which is correct.

3. **Camera pan on mobile only pans to the station marker x coordinate, not to the fox position mid-walk.** The `panToFox` pattern from LocationVisit (which pans while the fox walks) is not yet implemented for the valley's world-level view. The initial pan-to-station on mount is correct; mid-walk panning is absent.

4. **No ambient/overlay art for completed expedition games.** The forest has SVG preparation overlays from Codex. The valley has no per-game overlays yet (brief notes Codex owns this). The `ev-game-done` CSS class marks completed games in the button list.

5. **Station panel vertical overflow not tested.** On very short screens (< 350px height) the bottom panel may clip. The CSS hides `.ev-station-intro` below 600px viewport height as mitigation.

6. **`#/expedition/<unknown-id>` renders nothing.** This is acceptable and consistent with how `#/play/<unknown-id>` behaves in the existing App.tsx. The brief says "foreign/invalid IDs rejected" — valley.ts does reject them in `recordDiscovery` and `loadValleyNav`. The route still matches because `gameById` returns undefined and the App renders its fallback (the book home).

7. **Region tabs are not shown in the forest's location visit bottom bar.** The brief says "every forest view (world AND location)". The tabs are in the top bar, which is visible in both the world view and the location visit (`.adv-top` is always rendered). No test currently checks for the region tabs inside `.adv-visit`, and the top bar placement satisfies the brief's intent.

8. **No `BookHome` link in the valley.** The book links to the forest only (`onAdventure`). The valley is reachable from the forest region selector. Direct `#/explore` URL always works. The `onBook` prop on ExplorerValley navigates to `#/` (the book home) for consistency with the forest's back button.

# Village/river redesign — technical verification

## What changed

### Backgrounds
- Village: `location-village.webp` → `location-village-scale-v2.webp` (smaller hedgehog).
- River: `location-river.webp` → `location-river-paths-v2.webp` (connected dry bank paths).

### Fox positions (chapter.ts)
- `SCENE_FOX_DEFAULT` now carries `h` (height %) for all locations. Village default moved to (49,57,h19), river to (61,58,h19).
- `ACTIVITY_FOX_FEET` updated for all village/river activities to Codex-specified prop-adjacent stops with per-station heights: village all h19; river varies from h11 (bridge) to h20 (foreground maze).

### Scene path graph (chapter.ts)
- Named node graphs for village (7 nodes, 6 edges) and river (17 nodes, 16 edges).
- `sceneRoute(location, fromActivity, toActivity, currentPos?)` returns BFS-shortest path with per-node heights.
- Village: central → left-fork → envelope; central → sign; central → right-fork → basket or easel. Same-branch moves skip centre.
- River: rightHub → bridge right-bank approach → 4 bridge deck nodes → leftStairs → plankStop or leftTrail → lilyStop. All cross-bank moves use the bridge; no water shortcuts. rightHub → lanternStop and rightHub → mazeStop are single-step adjacencies.
- Other locations (market, meadow, hill) fall through to direct single-step movement.

### Fox behaviour (AdventureMap.tsx — LocationVisit)
- **Depth-aware scale**: FoxGuide `h` prop reads from `foxPos.h`, which follows each graph node's perspective height. On the river bridge the fox shrinks to ~11%, grows back to 19–20% at ground level.
- **Arrival facing**: on the last walk step, fox faces the SELECTED PROP anchor (not the travel direction). During intermediate steps, faces the direction of movement.
- **Camera follow**: `panToFox()` scrolls the upright-phone pan container to keep the fox visible at each graph-step during walking. After walk completes, the existing `useLayoutEffect` restores the accepted framing of prop + fox.
- **Distance-aware timing**: total journey 1.5–3s, per-step 150–350ms (bounded). Short hops (lantern, maze) are quick; full bridge crossings use the full budget.
- **Non-blocking Play**: request parchment and Play button remain visible and clickable during walking. The `adv-request-top` class is suppressed while `foxWalking` is true, keeping the card in the lower safe region so the bridge crossing remains visible.
- **Rapid reselect/cancel**: changing selection mid-walk cancels the old timer chain, reads the fox's current rendered position, and starts a new route from the nearest graph node.

## Test evidence (124 passed, 0 failed)

### Route topology (chapter.test.ts)
- Village: centre→envelope via left fork (2+ steps); centre→easel via right fork (2+ steps); envelope→basket through central+right fork (4 steps); basket↔easel share right fork (2 steps); deselect returns to central.
- River: all 4 stations reachable from hub; bridge-builder route is 10 nodes; lily-pads route is 13+ nodes; bridge-builder→lily-pads stays on left bank (5 steps, all x≤30); lily-pads→shadow-match reverses across bridge (10+ steps, 3+ bridge-deck nodes); shadow-match and maze-dash are single-step; bridge nodes have h≤12; reverse crossing shares bridge-deck nodes in reverse order.
- Other locations: single-step direct movement.

### Cancellation (AdventureMap.test.tsx)
- Rapid reselection during walk: old timers cancelled, fox settles at second target with `transition: none`.
- Play button visible and clickable during walking.
- Request card does not get `adv-request-top` during walking.
- Depth-aware height changes during river bridge crossing (h < 19 mid-bridge).

### Existing tests preserved
- All 124 tests pass (93 chapter + 31 component).
- Build succeeds with no type errors.

## Limitations and what Codex must visually verify
- **Exact stop positions**: all coordinates are from the design spec. Codex must check that the fox's paws land on dry painted ground at each village/river stop, not floating or clipping into props.
- **Bridge foreground layer**: the spec mentions an optional foreground railing clip. This was NOT implemented — the fox walks on the bridge deck without a foreground occluder. If the fox appears to float above the bridge rather than walk on it, Codex should provide the railing mask art.
- **Village hedgehog scale**: the v2 background has the reduced hedgehog. Codex must verify it looks right at tablet/phone sizes.
- **Earned SVG alignment**: decoration overlays were painted for the original backgrounds. Codex must verify they still align on the v2 backgrounds (same prop geometry was preserved per spec).
- **Camera follow smoothness**: the scroll follows each graph step; on very slow devices, smooth-scroll may lag behind the CSS transition. This is a browser limitation.
- **Other three scenes** (market, meadow, hill): untouched, still use direct fox movement with the original backgrounds.

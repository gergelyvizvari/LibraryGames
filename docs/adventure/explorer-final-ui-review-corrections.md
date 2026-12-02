# Explorer Valley — UI Layout Corrections Evidence

Targeted at every visible gap from the final native-render review. `npm run build` ✓, 93/93 tests ✓.

---

## 1. Explicit absolute header rows (186px total)

**Problem.** All three header rows inherited the global `.adv-top` rule (`top: calc(10px + env(…))`), collapsing them all to the same y-position. `:first-of-type` selector was unreliable because a painting `<img>` precedes the rows.

**Fix.**

- `explorer-valley.css` — `.ev-valley .adv-top` overrides: `position:absolute !important; top:0; height:70px; z-index:7`.
- `.adv-region-strip` globally: `position:absolute; top:70px; height:52px; z-index:7` (covers both forest and valley).
- `.ev-station-nav`: `position:absolute; top:122px; height:64px; display:grid; grid-template-columns:repeat(4,minmax(0,1fr))`. Removed `flex:1` that previously pushed it through the painting.
- Removed `display:flex; flex-direction:column` from `.ev-valley` root.

---

## 2. Local `fitValley` — valley-specific geometry

**Problem.** `fitForest` ignored `top/bottom` params on desktop (always cover-scales). Valley's usable painting area beneath the 186px header was not respected.

**Fix.**

- `fit.ts` — added `export const VALLEY_HEADER = 186` and `export function fitValley(w, h, panelH): ValleyFit`:
  - **Desktop/landscape**: contain painting within `width × (h − 186 − panelH − 8)`, centred both axes, `scroll: false`.
  - **Upright phone** (`h > w * 1.05`): scale to fill available height exactly, pan sideways when wider than screen.
- `ExplorerValley.tsx` — imports `fitValley, VALLEY_HEADER`; replaces `fitForest` call; view container gets `style={{ top: VALLEY_HEADER, bottom: panelH + 8 }}`.
- Removed unused `CheckMark` import.

**Geometry tests** (`src/shell/adventure/fit.test.ts`, 7 tests):
- Desktop: scale ≤ screen width and available height; painting centred both axes.
- Tiny screen: `availH` floors at 60px.
- Upright: fills available height exactly; pans when wider than screen; `y` is always 0.
- `VALLEY_HEADER === 186`.

---

## 3. Forest with region strip reserves 122px

**Problem.** Forest with `onRegion` still passed `top:70` to `fitForest` and `LocationVisit`, clipping the fox's feet under the new 122px header.

**Fix.**

- `AdventureMap.tsx` — `const topBar = onRegion ? 122 : 70`; passed to both `fitForest({ top: topBar, … })` and `<LocationVisit topBar={topBar}>`. Original forest (no `onRegion`) unchanged at 70px.
- `LocationVisit` signature: `topBar?: number = 70`; `fitVisit` / `fitVisitUpright` receive it.

---

## 4. Request parchment clears region strip

**Problem.** `.adv-request-top` had `top: calc(78px + env(safe-area-inset-top))` hardcoded, sitting under the region strip when `topBar = 122`.

**Fix.**

- `styles.css` line 2106: `top: calc(var(--top-bar, 70px) + 8px + env(safe-area-inset-top))`.
- `AdventureMap.tsx` `adv-visit` container: `style={{ '--top-bar': `${topBar}px` } as React.CSSProperties}`. Forest default resolves to same 78px offset; forest-with-region resolves to 130px.

---

## 5. Station pins: icon + progress badge

**Problem.** Station discs showed only a plain `0/2` count — no icon to identify the station.

**Fix.**

- `ExplorerValley.tsx` station disc:
  ```jsx
  <span className="ev-station-disc">
    <span className="ev-station-disc-icon">
      {gameById(station.games[0]) && <Icon icon={gameById(station.games[0])!.meta.icon} />}
    </span>
    <span className="ev-station-disc-badge">{complete ? '✓' : `${prog}/2`}</span>
  </span>
  ```
- `explorer-valley.css` — `.ev-station-disc-icon` (60% opacity icon), `.ev-station-disc-badge` (absolute corner, gold text, small font).

---

## Test run

```
npx vitest run src/shell/adventure/fit.test.ts src/shell/App.test.tsx \
  src/shell/adventure/ExplorerValley.test.tsx src/shell/adventure/AdventureMap.test.tsx
Test Files  4 passed (4)
Tests       93 passed (93)
```

```
npm run build
✓ built in 760ms
```

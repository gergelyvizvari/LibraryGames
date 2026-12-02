# Entry & Reward Clarity — Implementation Verification

Generated: 2026-12-02 by Claude Code.

## Test and build results

```
npx vitest run src/shell/adventure → 2 test files, 104 tests passed, 0 failed
npm run build                      → ✓ built, no type errors
```

## Changes implemented

### 1. World intro copy shortened

EN: `Tonight is the Lantern Festival! Let's help Hedgehog send the invitations.`
HU: `Ma este Lámpásünnep lesz! Először segítsünk Süninek a meghívókkal!`

Replaces the longer five-places question. Same line spoken by Listen action.

### 2. Destination-aware world CTA

World quest Go button now shows per-location labels via `adventure.goTo.<loc>` keys:

| Location | EN | HU |
|----------|----|----|
| village | Visit Hedgehog | Sünihez! |
| market | To the market | A piacra! |
| meadow | To the meadow | A rétre! |
| river | To the river | A folyóhoz! |
| hill | To Lantern Hill | A dombra! |

Existing pictogram and layout preserved. Generic `adventure.go` key kept for other uses.

### 3. Reward next-task acknowledgement

Quest reward CTA changed from `adventure.go` ("Let's go!" / "Indulás!") to `adventure.nextTask` ("Next task" / "Következő feladat") when there's another incomplete activity at the current location. Existing complete-place and explore labels unchanged. Still selects next task without auto-launching.

### 4. Reveal classes tied to pending reward

`adv-visit-overlay-new` and `adv-prop-fresh` now require `rewardHere && lit === a.game` instead of just `lit === a.game`. This prevents the reveal animation from replaying when revisiting a location where the reward was already acknowledged. Earned decorations and completed checks remain visible — only the entry animation is suppressed.

## Tests updated

- 4 existing tests updated: "Let's go!" → "Visit Hedgehog" (destination-aware CTA for village)
- 1 new test: **no replay reveal on return** — seeds `recordMission('story-order')`, renders at village, verifies overlay-new and prop-fresh present while reward pending, dismisses reward, verifies classes gone, navigates to market and back to village, verifies reveal classes stay off while decoration and prop-done remain

## Files changed

| File | Change |
|------|--------|
| `src/i18n/en.ts` | Shortened `adventure.intro`; added `adventure.goTo.*` (5 locations) and `adventure.nextTask` |
| `src/i18n/hu.ts` | Shortened `adventure.intro`; added `adventure.goTo.*` (5 locations) and `adventure.nextTask` |
| `src/shell/adventure/AdventureMap.tsx` | World Go uses `adventure.goTo.<loc>`; reward CTA uses `adventure.nextTask` when next exists; `justDone` gated on `rewardHere` |
| `src/shell/adventure/AdventureMap.test.tsx` | 4 text updates + 1 new no-replay-reveal test |

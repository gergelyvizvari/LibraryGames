# Game Art Review — Final Fixes Verification

**Branch**: adventure/lantern-world-local | **Date**: 2026-12-02

## Three Final Fixes

### 1. Frame Border: Constant 30-unit Cropped Strips

**Problem**: Frame padding reduction worsened boundary corridor obscuring. Single stretched cell scales proportionally with grid.

**Solution**: Four separate cropped atlas strips (constant 30px thickness, entirely outside viewBox 0,0 to W,H):
- **Top**: SVG x=-30, y=-30, w=W+60, h=30 | viewBox "200 0 100 10"
- **Bottom**: SVG x=-30, y=H, w=W+60, h=30 | viewBox "200 90 100 10"
- **Left**: SVG x=-30, y=0, w=30, h=H | viewBox "200 10 10 80"
- **Right**: SVG x=W, y=0, w=30, h=H | viewBox "290 10 10 80"

Each strip: nested SVG with style overflow:hidden, full atlas image at x=0, y=0, width=300, height=100, preserveAspectRatio=none. Root `.md-art` remains overflow:visible (frame pieces outside viewBox).

**Result**: Frame rim entirely exterior; playable floor 0,0 to W,H untouched. At 10×12 grid (1000×1200 maze), rim clears all corridors.

**Files**: `src/games/maze-dash/Garden.tsx`

---

### 2. Mushroom Sprite Top Artifact

**Problem**: Mushroom cell shows pine trunk speck in top 3% gutter.

**Solution**: Added optional `topInset` parameter to `AtlasCell`:
```tsx
viewBox={`${col * 100} ${y} 100 ${height}`}  // y = row*100 + topInset
```
ObjectArt passes `topInset={id === 'mushroom' ? 3 : 0}`, cropping top 3% of mushroom cell only. Shadow/source sprite unchanged; only viewport adjusted.

**Files**: `src/kit/art/matching-v1/MatchingArt.tsx`

---

### 3. Frame Geometry Test

**Coverage**: Verifies rim rectangles stay outside playable floor at large grid (10×12 test case).

**Files**: `src/games/maze-dash/logic.test.ts` (+1 test)

---

## Test Results

```
✓ src/games/maze-dash/logic.test.ts (9 tests)
✓ src/kit/art/matching-v1/MatchingArt.test.ts (5 tests)
—————————————————————————
Total: 14 tests pass
```

---

## Build

✓ Success (808ms). No TypeScript errors in owned files.

---

## Summary

Frame now uses cropped painted timber strips at constant 30-unit thickness, positioned entirely outside playable floor. Mushroom sprite artifact removed by viewport top-inset. All tests pass; build clean.

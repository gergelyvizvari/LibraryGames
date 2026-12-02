# Finish pass — Codex review corrections

Latest user steering: Greg finds inter-location navigation cumbersome. Implement [direct-location-navigation.md](./direct-location-navigation.md): expose the five-place strip and All games in every visit, not only on world. This is part of finishing the same world task.

Do these before opening the review harness in a browser. The real user's save is 3/20 and must stay untouched. The current static decoration-art proof was safe to inspect; no fixture harness has been opened yet.

## Isolated harness safety and reliability

The initial `dev/review-entry.tsx` draft assigns functions to `localStorage.setItem/getItem` on the Storage instance. This is not an acceptable isolation boundary: browser Storage has named-property semantics, and the draft forwards unrelated writes to real storage anyway (`sound.setMuted` in Tools writes `lg.muted`). Use a genuine injected in-memory adapter (narrow optional review prop, or guarded dev-only storage override used by chapter's safeStorage). Do not monkey-patch the real Storage object or prototype, and do not forward any review interactions to real storage. Normal app persistence stays unchanged. In review, language/mute must be memory-only; either provide isolated Tools behavior or omit external share/support actions in the review surface. Do not disable the user's real saved audio setting.

`market-reward` must seed chapter-minus-just-earned, synchronously call `recordMission` into the same in-memory adapter before first mount, and only then render the world. The draft's dynamic import promise runs after mount, and can be missed by the `peekJustLit` initializer. No async race or StrictMode double initialization. Fixture switching resets memory, case+locale params are validated, and review controls must not cover the real top bar in screenshots (hide controls unless `controls=1` or keep a small toggle outside the product).

Add a meaningful focused check that a spy on REAL `Storage.prototype.setItem` sees no calls while initializing all fixtures and navigating, changing language/mute, dismissing reward/finale and reopening chooser. No full suite. Confirm the production entry/build excludes dev harness.

## Production asset integration

The first implementation uses literal `/src/shell/adventure/art/preparations/${id}.svg` URLs. These work in Vite dev but are not emitted/rebased into the production bundle. Import the artwork through Vite (explicit imports or eager `import.meta.glob` with URL imports), keeping all twenty activity and five completion assets bundled. Validate that built output has no `/src/` runtime URLs for this feature and the assets are emitted. This is an actual production integration defect, so a build rerun after correction is warranted.

## Changed-flow checks

The chapter suite alone does not exercise new modal/inert/chooser/quest buttons. Add focused component tests with installed testing-library/jsdom for quest Go selecting the right activity, chooser selection, reward acknowledgement, usable modal focus/escape and restored background inert state, plus isolated review storage. Cover actual user interactions rather than reproducing hard-coded values. No minigame tests/full suite.

## Initial native-browser observations (normal app, 3/20 preserved)

World All games dialog opens with close focused; all twenty localized game choices are grouped by place. Choosing Busy Bees entered Rainbow Meadow with the correct request selected and did not launch the game. Guide stood on the meadow path. This path passed. The location request still lacks the requested explicit listen/repeat control (only Play is shown); add the compact speaker control using existing mute-aware voice behavior, keeping one primary Play action. Native-browser visual checks of rewards/finale wait until fixture isolation is corrected.

## Actual finale return context

The 20th completion returns with `nav.location='hill'` (or whichever location was last played), not `world`. Current world painting only renders for `view==='world'`; LocationVisit is hidden during finale. That combination leaves only the blurred backdrop behind the finale instead of the decorated forest. Render the actual world during finale regardless of stored location; dismissal's Explore should land on the world with all choices available and no stale reward blocking it. Preserve the seen flag and earned set. Seed the `finale` fixture with `location:'hill', activity:'firefly-night'` (and the genuine last-reward context if useful) so the review does not hide this issue. Add a focused regression check for finale rendering/closing after a location return.

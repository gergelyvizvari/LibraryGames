# Codex second visual review — remaining release blockers

## CURRENT: final quest hand-off correction after 954 passing tests

The CSS/card/phone/storage fixes below are now verified or tested. Do not redo them. Codex has now visited all five painted locations, checked the actual contained painting/card at 390×844 in EN/HU, and inspected 1024×768 and 768×1024. Visible fox steps were observed when selecting a different prop. A real Animal Sounds launch → browser reload → early exit restored the selected activity and place without granting progress.

Codex then completed all SIX Clock Catch tasks via the real UI, received its sticker, returned to Lantern Hill, saw the new localized clock reward, 2/4 at the location and 3/20 overall. **One final quest-flow defect was observed**: clicking the reward's “Let's go!” button only dismisses the toast and presents the just-completed Clock Catch request with Play again. In quest mode, the primary acknowledgement should lead onward, not invite immediate replay of the completed mission.

Make this focused behavior correction:

- Quest mode: acknowledging a newly earned reward selects the next incomplete activity at the current location and displays its request/Play action. If the location is complete, return to the world with the next global suggestion. Preserve final-festival behavior at 20/20. Replays remain available through the prop/activity chooser.
- Explore mode: acknowledging the reward clears the selection and stays at the current place, so the child can freely choose the next activity. Use an appropriate existing localized label (look around/keep exploring rather than implying an automatic next quest).
- A dismissed reward must stay dismissed during a location → world → location round trip. `backToWorld` currently resets rewardDismissed=false; remove this repeated announcement behavior. A genuinely NEW completed activity should still show its new reward on the next game return.
- Add focused meaningful interaction coverage for this acknowledgement/next-selection behavior and dismissal persistence. Keep the existing twenty-game catalogue, images, other routes and all saves. No new product design or broad refactor is needed.

Run npm test/build after this small final correction and update evidence. Local server is already running on 127.0.0.1:5173. Do not commit/push/deploy. Codex will verify the acknowledgement interaction in the actual UI before sign-off. Current real browser progress includes the legitimately earned Clock Catch result; do not clear browser storage.

## Latest visual recheck after 953 passing tests — one focused CSS fix remains

Do NOT redo the three structural fixes below: they are implemented. Codex rechecked 390×844 in native Chrome: the entire Lantern Hill painting now fits, all four prop markers align, and the four activity chips wrap in two rows. However the selected request card still starts at the viewport midpoint and extends off the right edge, clipping its text and button area. The same centering is used for rewards.

Concrete cause visible in current CSS: there are TWO global `@keyframes popIn` definitions. The original around line 278 animates individual `scale`, preserving positional transforms. The new adventure definition around line 2035 animates `transform: scale(...)`, overrides the shared animation globally, and destroys `.adv-request` / `.adv-reward`'s `translateX(-50%)` centering while `animation-fill-mode: both` is active. Remove the duplicate adventure keyframes and reuse the existing shared animation (or uniquely name an adventure animation that preserves positional transforms). This also protects existing games using popIn. Keep request and reward fully centered within 390×844 in both EN/HU, including after the animation ends and with reduced motion. Do not suppress the entire animation system to hide the issue.

For the portrait fallback, the large empty area below the contained painting is currently solid near-black. Preserve the finished storybook feel with a subdued blurred version of the same location art behind the contained stage, or another calm scene-derived background; no new art generation is needed. Keep controls readable and all destinations unclipped. This is a small presentation correction, not another layout redesign.

One final existing-scope edge to verify while finishing: after `finaleSeen:true` is set but setItem fails, stale stored data with the same completion count and `finaleSeen:false` must not reset the session's seen flag. Ensure the fallback retains that flag as well as completed IDs. Update evidence, run npm test/build and report exact final results. Codex will recheck the actual rendered card before sign-off.

Observed in native Chrome on 2026-12-01 after the painted-location correction. Preserve all original work, keep local only. Claude owns implementation/tests.

## Observed success

The new Acorn Market is a coherent illustrated visit, with four recognizable physical props and localized request/play actions. The fox is a separate character on the central ground. Contextual guidance now describes the market. Quest and Explore controls are visible in world view. Previously earned Colour Sort result remains 1/4 and 1/20 after reload. This is a substantial improvement over the list panel.

## Blocker 1: phone geometry

Reproduction: in Chrome DevTools Responsive mode set viewport to 390×844; open Acorn Market and select Acorn Shop. Actual visual evidence: the shop image is heavily cropped at left/right, fruit counter and picnic hamper are outside the visible frame, but their markers still use percentages of the viewport (so they float on the central path). The request card extends beyond the right screen edge and its text is clipped. Bottom activity chips overflow horizontally. This is not a finished phone fallback.

Fix all five places using one correctly bounded 4:3 painting stage: artwork, helper, prop anchors and reward overlays share the same coordinate bounds. On portrait fit the whole image above a reachable guidance/actions area; reduce surrounding decoration before reducing touch targets. Use the secondary activities as a clear wrapping or vertical accessible choice if painting becomes too small. A thin viewport-height `object-fit: cover` image with viewport-relative anchors cannot work. At 390×844 and 768×1024, all four prop destinations, complete request text and Play/Back controls must remain reachable and unclipped. Preserve generous touch targets. Check 1024×768 too.

## Blocker 2: visible guide journey

The current location visit replaces/covers the overview immediately, and its helper always has walking=false. The overview walk effect changes foxAt while depending on foxAt, so its next run cancels walking; direction is also recomputed after source becomes destination. Provide a coherent visible journey (brief, cancellable/non-blocking) to the selected destination, or have the helper visibly walk between the selected props on the close-up. It must actually take steps and maintain facing for the full movement, not be hidden by the destination layer. Read the final Overview ground-path guidance section of `lantern-world-art.md`; use its ground foot positions and waypoints, not river/roof coordinates. Reduced motion shows the same final state with no forced wait.

## Blocker 3: preserve progress when storage itself is inaccessible

In addition to getItem throwing, test the localStorage property getter throwing (safeStorage returns undefined) and setItem throwing with later reads returning null. A completed stage followed by GameFrame unmount/map remount must retain session progress. The current loadChapter(undefined) parses null and overwrites memChapter with fresh state. Fix the actual scenario, not only a mock storage.getItem exception.

## Finish the promised integration verification

Check navigation/selected activity/mode survive reload within a game and return to the right place; early exit awards nothing; duplicate completion awards once; reward dismissal persists for the current return event; 20/20 shows the skippable keyboard-accessible festival once; legacy free play does not mutate adventure progress. Add meaningful integration tests around real routing/completion, not only pure catalogue helpers. At a location, each completed activity should visibly light/change its prop, and 4/4 should feel festive; overlays must share painting bounds. Do not claim all twenty were manually played (Codex has sampled a complete Colour Sort stage only).

Run full npm test and npm run build after changes. Update verification document with actual final evidence and no stale first-pass limitations. Local dev server: http://127.0.0.1:5173. Do not push, commit, deploy or alter unrelated files.

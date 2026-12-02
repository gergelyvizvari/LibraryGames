# Codex experience review — Lantern World

Latest review: [2026-12-02 final world/navigation review](./world-experience-review-dec02.md). Direct place switching, corrected phone framing, reward/finale flows and completed-place guidance were reviewed. Claude reauthenticated, implemented the remaining corrections and passed 96 focused world tests; no minigame playthroughs or full-suite rerun were performed in this finish pass.

Status: local playable review; focused fox ground-contact correction implemented. Greg asked to stop existing-minigame testing and prioritize the world, guide and experience. Technical evidence is maintained by Claude in [lantern-world-verification.md](./lantern-world-verification.md).

## Delivered experience

Five distinct illustrated places connect twenty existing, real minigames. The forest overview and the post office, market, meadow, river and hill share the same autumn storybook palette. Each visit has four recognizable physical activity props, a short contextual request and a Play action. Quest and Explore are visible choices; activities have no prerequisite locks.

Codex supplied the product brief, bilingual story/reward copy, a clean sibling forest plate, four transparent fox animation frames and five finished location backgrounds. The original forest plate was preserved. Claude Code implemented the shell, progression, navigation, animations and technical checks.

The independent fox blinks/breathes, takes visible left/right walking steps when a different activity is selected, and reacts after a real completion. Earned preparations remain visible in the forest; the local prop marker also records completion. The world adds quiet fireflies, leaves, clouds and water shimmer. The final twenty-activity celebration is skippable and stored as seen.

## Actual graphical and gameplay observations

- **Five locations:** Codex opened all five illustrated visits in native Chrome and inspected the four props/activities. Future locations and their activities were selectable while still at 0/4.
- **Phone:** At 390×844, the whole 4:3 location painting fits, prop markers remain attached to the painted objects, four secondary choices wrap into two rows, and the request/Play card fits fully in English and Hungarian. Earlier cover-cropping and animation-centering bugs were corrected and rechecked. The unused portrait area uses a subdued version of the same scene.
- **Tablet layouts:** Inspected 1024×768 and 768×1024 using Chrome device emulation. The painting, prop buttons, request and return controls remained visible. These are emulated viewports, not physical iPad tests.
- **Moving guide:** Walking frames were visible, but this did not establish correct ground contact. Greg identified floating placement; Codex confirmed the market guide against the counter's vertical face and the overview village guide on rocks. This is a failed visual criterion, tracked in [fox-grounding-fix.md](./fox-grounding-fix.md).
- **Ground-contact correction:** Claude separated fixed paw anchoring from inner breathing/mirroring, reduced scale and added distinct scene/activity standing points and hub routes. Native Chrome review confirmed the village overview fox on the dirt outside the post office and the market fox standing on the clearing at default, Acorn Shop and Colour Sort positions. Walking and left-facing frames remained visible. River default stood on the dry bank; the lily stop needed one final upward adjustment to keep paws above the request card. This review launched no minigame. Claude reported a clean build and 69/69 focused adventure tests; no full-suite rerun.
- **Final lily-stop recheck:** After adjusting the standing point to 48/72, native Chrome showed all paws on the dry dirt bank, fully above the request card. The game was not launched and earned progress remained 3/20.
- **Completed Colour Sort:** Played all three boards through the real UI, received Painter Owl, and returned to Acorn Market with 1/4 and 1/20. This sample preceded the later reward-copy refinements.
- **Completed Clock Catch:** Played all six clocks through the real UI after the geometry/animation fixes, received Clockmaker Owl and returned to Lantern Hill. The centered `The festival clock is ready!` reward appeared, the clock prop gained a completion mark, the hill showed 2/4 and the world 3/20. The already-earned Firefly Night result was retained.
- **Early exit and reload:** At 390×844 in Hungarian, entered Animal Sounds, reloaded the browser within the game and exited before completing a task. Returned to Lantern Hill with Animal Sounds still selected and progress unchanged at 2/20 at that time.
- **Book and language:** Switched the market and requests between EN/HU; checked accents and natural short copy. Returned through world → existing illustrated book → Adventure. Existing book game bubbles and album entry remained accessible. Restored the original English setting after checks.

## Evidence boundaries

Codex manually completed Colour Sort and Clock Catch, and sampled launch/reload/exit for Animal Sounds. This is not a claim that all twenty games were manually completed. Claude's automated suite covers the catalogue, progression, storage/migration, navigation-state contracts and the existing game collection; state-integration tests are not browser end-to-end tests.

Physical-device touch panning, every game's every difficulty, and a manual twenty-game finale playthrough have not been performed. The real browser's earned results were preserved; storage was not cleared to manufacture a fresh state or finale.

## Local work preservation

Work is on `adventure/lantern-world-local`, based on `origin/adventure/lantern-festival` at `7aa8331`. The previous local branch `claude/project-thread-vriugh` still points to `cbc3153`. Pre-existing `.claude/`, `_animal-sounds-src/`, `art-trials/` and `marketing/` folders were kept. No commit, push, PR, deployment or production merge was performed.

## Final acknowledgement check

Claude corrected the acknowledgement flow and reported 957 tests passing plus a clean build. Quest acknowledgement selects the next incomplete local activity (or returns to the world); exploration acknowledgement clears selection; dismissed rewards remain dismissed. This last flow has code/state-test evidence, not a final manual playthrough. Additional existing-minigame playtesting was stopped at Greg's request; current work focuses on the world and fox placement.

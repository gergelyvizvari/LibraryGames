# Codex world experience review — 2026-12-02

Current status: the four corrections below are implemented; focused native-browser rechecks passed after reauthentication. The authentication incident and initial findings are retained as history, not current blockers.

Scope: world, guide, navigation, rewards and celebration. No minigame was launched or played during this review. Programming and technical checks remain Claude Code's responsibility. All changes remain local on `adventure/lantern-world-local`; no publishing.

## Observed passes

- Isolated `market-reward` fixture, HU, native Chrome: earned shop lantern, ribbon baskets and hamper decoration appeared; acknowledgement changed to Even or Odd's incomplete request with Listen and Play.
- The market's persistent five-place strip switched directly to Lantern Hill without visiting the world overview. Correct hill request appeared, with no stale market reward. Current place was visibly selected.
- At 390×844 the five place controls and All games remained reachable. The request, acknowledgement and chooser actions were readable in Hungarian.
- Isolated `finale` fixture, seeded from a hill return: the decorated world appeared behind the lower celebration surface. Skip was operable and returned to free choice. Explore opened the grouped game chooser on phone; close received focus, completed games remained selectable.
- Isolated `village-done`, EN, 1024×768: all four earned decorations and the completed-place garland appeared, with four completed prop markers and a grounded guide. All place controls and local activities remained accessible.
- Returned to normal `#/adventure`: real save showed **5/20** (market 1, river 2, hill 2), not either fixture's 3/20 or 20/20. This is the current observed real save, not a claim that Codex earned the extra results. No save was cleared.

## Issues found before the final implementation

1. **Upright activity framing:** camera currently centers only the prop. At 390×844, hill/Forest Feast put the fox outside the right edge. Frame both the selected prop and guide destination; retain the larger panning scene. Details in `direct-location-navigation.md`.
2. **Upright finale framing:** phone finale remains centered on the post office, while most rising lantern artwork is on the right side of the forest. During the celebration, frame the lantern sky/central-right world; on exit restore ordinary exploration framing. Keep skip immediate and reduced motion still.
3. **Completed-place guidance:** opening an already-complete place without a selected replay shows only `All done!` in the bottom bar. Add the specified brief thank-you/next-place action in quest mode (all local replays and direct place switching remain available). Avoid an empty or misleading next quest.
4. **Review audio isolation / current technical verification:** chapter/nav fixtures use a genuine memory adapter, but review Tools' mute still invokes the real storage-writing sound setter. The attempted Claude continuation was blocked by revoked OAuth credentials; do not claim its requested mute fix or new checks ran. Never monkey-patch Storage. The latest existing report is 87 focused tests/build pass; the five later direct-navigation tests are present but this continuation did not run them.

## Resolved Claude authentication incident

`claude --resume a7f8bd60-c7d3-4dfd-b15e-a95d66c9e02c ...` returned `401 authentication_error: OAuth access token has been revoked` before doing any work. Greg has been asked to run `claude auth login`. Once authenticated, implement only the concrete remaining corrections above, perform focused world checks/build as warranted, then Codex rechecks the affected views. No existing-game full suite/playthroughs.

Update: Greg reauthenticated successfully; Claude resumed the four corrections at 01:24 UTC on Dec 2. The authentication blocker is resolved. Completed implementation and visual recheck evidence follows.

## Final implementation and visual recheck

Claude implemented the camera corrections, completed-place guidance and genuine mute-storage injection. The focused adventure suite passed **96 tests** (76 chapter, 20 component); the production build passed and includes all 25 decoration SVG assets. No full minigame suite was run. A subsequent camera dependency correction ensures selecting/deselecting the suggested activity recenters even when the derived suggested-game ID stays the same. Claude's final `npm run typecheck` passed after that one-line correction; no unnecessary build/full-suite rerun followed.

Codex rechecked the real component in isolated fixtures, in native Chrome at an emulated 390×844 viewport:

- **Hill / Forest Feast:** selected prop and entire fox were simultaneously visible; paws rested on the path. This resolves the previously clipped fox.
- **River / Lily Pad Pairs:** selected pond marker and entire guide were visible together; the guide stayed on the dry bank and above the interface.
- **Idle hill:** with no activity selected, the camera used the guide's actual default standing point. After selecting and deselecting Firefly Night, the fully visible idle composition returned correctly.
- **Finale from a hill return:** the camera showed the central/right illuminated forest and lantern sky above the lower celebration surface. Both continuation and skip remained available.
- **Completed village:** the new Hungarian thank-you and “Segítsünk a többieknek!” action fit on phone. The action entered the market with Acorn Shop selected, without launching a minigame or visiting the overview.
- **Real save preservation:** after returning to the normal app, progress still showed 5/20; fixture progress was not transferred. No minigame was launched during this pass.

The only console error inspected during fixture review was a missing `/favicon.ico` for the dev entry; it was not a game/world runtime failure. No scope expansion was made for that dev-only icon.

Physical-device touch and interrupted world-walk perspective at every possible instant were not exhaustively tested. The stated browser evidence covers desktop Chrome device emulation, not a physical iPad. Work is ready for Greg's local experience review; no commit, push, PR or deployment occurred.

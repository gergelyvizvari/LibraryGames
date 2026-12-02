# Next planned slice: natural, interruptible fox movement

Scope accepted from the original moving-helper requirement; Codex product/motion review, Claude Code implementation/tests. Preserve all current local work, same branch, no commit/push/deploy, no minigame work/full suite.

Codex inspected the current controllers after completing the world/navigation pass and found concrete motion inconsistencies:

- LocationVisit schedules 450ms waypoint legs / 700ms direct legs, while FoxGuide defaults to 1100ms CSS transitions. A second leg starts before the first reaches the hub, and walking ends before the actual transition, potentially snapping the fox to the target. Match supplied stepMs and timer duration for every leg.
- The position refs store the last CSS target rather than the current rendered foot position. Interrupted movement should start from the rendered/interpolated position, with consistent height, rather than reusing the old settled location. Keep the existing landscape routes/hub safe points and paw anchors. Do not make a large animation framework.
- Overview `from === to` can short-circuit even when a previous walk was interrupted before returning to that settled location; ensure all timers are cancelled and the character actually reaches the requested point. Fix reduced-motion facing calculation before overwriting source position.
- Inner button's inline flip `transform` competes with breath/hop CSS keyframes that also animate `transform`. Preserve facing during idle/happy animation using independent animation properties or a small inner visual layer. Fixed outer paw anchor remains stable.

Acceptance: a selected prop makes the fox take readable steps; it reaches the hub before the next leg, stops at its ground point, keeps correct facing, and handles quick repeated choices/clear selection without teleport or stale timers. The existing camera, place navigation, quests, save data, artwork and game mechanics remain intact. Reduced-motion uses the same final foot point without walking/hop. Keep motion brief and non-blocking.

Validation budget: meaningful focused adventure/motion regression checks with fake timers for cancellation/arrival/duration, typecheck/build once as warranted. No minigame tests or catalogue-wide replay. Codex does a short native-browser movement review at one location and checks that the accepted idle/phone geometry remains. Report exact checks and genuine limitations in a short motion verification note.

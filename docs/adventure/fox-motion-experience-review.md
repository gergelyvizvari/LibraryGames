# Codex motion experience review — 2026-12-02

The next planned quality slice addresses visible movement, not minigame mechanics. Technical results are owned by Claude in `fox-motion-verification.md`.

## Native-browser observation

Used the actual world component in the isolated `market-empty` fixture. Selected Even or Odd, then immediately Acorn Shop, without launching either game. Captured the fox's left-facing walk frame on the market clearing after the interrupted choice. After arrival it stood with paws on the dirt, faced left toward the acorn counter, and kept that facing during idle breathing. The correct Acorn Shop request remained selected. No reward or completion was created.

Returned to the normal local app: real progress remained 5/20. No minigame was launched, no storage was reset and no commit/push/deployment occurred.

## Follow-up from code review

The first motion pass fixed location visits and shared sprite facing, but left the separate overview controller's early-return/current-position/reduced-motion comparison issues unchanged. Codex explicitly returned those to Claude rather than accepting the broad completion claim. Overview correction and its focused evidence are tracked separately in the technical note.

Final result: Claude corrected the overview controller too, and reported **103 focused adventure tests passed**, clean typecheck and clean build. The three new overview regression checks cover walk completion, interruption/return cleanup and reduced-motion snap. Overview behavior has focused technical evidence; the native-browser observations above specifically cover the location-visit motion. No claim is made that every overview interruption was manually observed.

The screenshots establish the observed direction, pose and grounded arrival, not a frame-by-frame proof that every possible interruption path is perfect. Physical device touch and dynamic reduced-motion changes were not manually tested.

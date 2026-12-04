# Opening the storybook

Greg asked for the book to actually open. The earlier transition faded between two full-screen paintings; the new design uses a separate front cover, inner cover and paper layers with a spine hinge.

## Product contract

- A short opening on app load: closed book, cover turning around its spine, visible page thickness and turning sheets, followed by a camera zoom into the illustrated right-hand page. That painted world fills the screen before the game bubbles become available.
- Keep the fox, rabbit and background painting stationary. The turning book is its own foreground object; never rotate the whole scene.
- The requested zoom extends the sequence to about 3.2 seconds: roughly 2.1 seconds opening, 0.85 seconds camera move and a short dissolve. Keep the opened cover/page poses throughout the camera move. An accessible localized Skip action stays outside the moving camera; reduced-motion users go straight to the open book.
- Returning from a game or the sticker album goes straight to the launcher. A full page reload can replay the opening. Do not use or clear game progress, favourites or saved layout for intro state.
- Hide the launcher controls from pointer/keyboard access while the opening is active. Restore them on completion or skip, including a fallback when an animation event does not arrive. Clear timers/listeners on unmount.
- Fit the open spread on narrow phones and short landscape windows. Use lightweight CSS perspective and transforms without a 3D engine or new dependency.

## Art

`src/shell/book/art/book-cover-v1.webp` is a 600×800 portrait cover texture, matching the existing dark teal book with gold tree emblem. It is a flat material for the rotating cover plane, without baked-in scenery or perspective. Source PNG: `exec-c2510ec5-ea63-4050-b035-04fc3e224047.png` in generation directory `01a23293-5088-7252-a2bc-7ffa238e1a79`.

## Review

Claude Code owns implementation and targeted lifecycle/interaction tests. Codex owns the motion and visual review. The computer-use connection currently reports native-pipe startup failure and unavailable browser host; final native motion review is therefore not yet established.

Final targeted verification: BookOpening 14 tests, BookHome 68 tests and launcherArt 6 tests passed (88 total), including real React StrictMode, skip during zoom, retained camera pose through dissolve, arrangement exit and background taps. `npm run build` passed, as did `git diff --check`. Browser connection was retried and remained unavailable; timing and appearance still need a native visual review.

## Launcher arrangement follow-up

The Done action replaces Arrange at the same location, including the compact More menu. A neutral background tap or Escape ends arrangement; a drag release onto an empty slot or a page swipe keeps arrangement active. Completed moves remain saved, while cancelling an unfinished drag restores that drag's starting layout.

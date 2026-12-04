# Book launcher redesign

Current product agreement, December 3, 2026. Local branch: `fix/mobile-world-density`.

The book replaces the fox-following adventure navigation. Keep all 51 registered games, existing art, audio and saved progress. The old forest and valley source and saves remain in the repository.

## Layout

- Twelve positions per page: three columns and four compact rows, or six columns and two rows in short landscape windows.
- Center a width-limited inner grid within each full-width swipe page. Rows start at the top with modest fixed gaps. Partial pages use the same top anchor.
- Size bubbles using both available width and height. Reserve separate two-line captions, including long Hungarian names.
- Artwork fills almost the entire circle: thin rim and subtle glass reflection, without a broad translucent ring.
- Category glyphs must be clearly visible: 36px translucent glass bubbles with bold 26px cream symbols at the upper-right of the circle. No opaque cream disc. Use recognisable objects (cards, lightning, speech, target, arithmetic, book, keyboard, puzzle piece, shapes, globe). Accessible names include the localized title and category.
- A background-free heart at the lower-left of each circle toggles favourites using the existing progress storage. Previously saved favourites remain selected. The heart has its own 44px touch target and never launches the game or starts a drag; it is hidden during arrangement. Reuse the shared semantic FavButton.
- Keep the painted background visible below the rows. The compact header offers album, language, sound and More; Arrange mode has Done.

## Interaction

- One tap opens a game. Horizontal swipes follow the finger and snap between pages. Accessible page controls also work by keyboard.
- Hold a bubble to enter Arrange mode, or use the visible Arrange action. The held bubble follows its original grab point at its actual size. Other bubbles shift live; releasing retains the visible arrangement.
- Empty positions accept drops. Moving to one leaves a hole at the source; moving onto an occupied position shifts intervening games. Empty positions show subtle drop areas only during arrangement.
- Dwell near a page edge to change pages while dragging. Keyboard arrows also reorder. Done or Escape exits; cancellation cleans up and restores the drag snapshot.
- Escape or Done during an unfinished drag restores only that drag's starting positions, preserving earlier completed moves. Clear pending hover and edge timers, pointer capture, ghost and drop target so the next gesture works normally. Page changes clear stale hover targets from the previous page.
- Save positions, including holes, in `lg.book.layout.v2`, separately from progress and stickers. Migrate `lg.book.order.v1` without overwriting it. Reject unknown and duplicate IDs, append new games, and tolerate corrupt or unavailable storage.
- Restore the current page after playing or reloading. Legacy adventure/explore/map/list routes open the book. Valid quest/expedition game links open ordinary games and return to the book.
- Album and privacy pages scroll normally. Launcher fixed-layout/header styles must not leak into the album. Classic games retain normal page layout; scene games retain fullscreen frames.

## Verification and ownership

Claude Code implements and runs technical checks. Codex reviews product behavior and visuals. Never clear actual browser saves or fabricate earned stickers.

The launcher and album routing passed 135 focused tests across five files and a production build after the scroll fix. The subsequent full-width empty-slot and fast-drop corrections passed 75 focused BookHome/slot tests and another production build. The counts overlap and must not be added together.

Native Chrome confirmed album scrolling at desktop and 390×844, partial-page top alignment, hold-to-arrange, drag to an empty slot, and persistence after reload. The test move was reversed through the UI, preserving the user's previous layout. A populated page was reviewed at 320×568 and 844×390, including Hungarian labels: cells fit without overlapping, although long titles wrap tightly in narrow cells. Earlier checks confirmed tap-to-open and swipe paging.

Physical iPhone touch feel and cross-page edge-dwell remain separate device acceptance checks. Native checks share the user's Chrome session and pause when its state is actively changing.

Follow-up hardening: Escape/Done now fully cancel an unfinished pointer drag. Edge transitions clear stale hover timers. The final focused BookHome/slot run passed 83 tests, including actual page-change assertions, drop on the next page with 51 unique game IDs, cancellation after crossing pages, and stale-hover timing. The production build passed after the implementation changes; the final follow-up changed tests only. Native Chrome also confirmed More → Arrange → Escape and retained game focus. Physical touch acceptance remains outstanding.

No redesign changes have been committed, pushed or deployed yet.

Latest visual follow-up: background-free favourite hearts and translucent category bubbles were reviewed at 390×844. A favourite was toggled, confirmed after reload, and returned to its prior state through the UI; existing saved favourites were preserved. The initial four replacement illustrations were subsequently superseded by a unified 51-game animal-and-prop family; see `launcher-icons.md` for coverage and verification.

Album background follow-up: `#/stickers` uses a dedicated full-viewport painted book backdrop (portrait/tall and landscape/wide) behind the scrolling content. The album uses `app-wide`, never the scroll-locking `app-full`; its readable card width stays constrained. App and Stickers tests passed (30 tests). Native verification is currently limited by the unavailable computer-use connection.

Header follow-up: launcher actions stay directly visible at phone widths, without a More menu. Use matching dark teal glass surfaces and cream outline glyphs, with a clear gap above the first row's category badges. Other screens retain their existing toolbar. Leaving arrangement clears the programmatic focus from game cells; Escape returns focus to Arrange, and ordinary keyboard navigation keeps a visible focus indicator.

The header/focus follow-up passed 94 targeted tests across BookHome, Tools, BookOpening and launcherArt, plus the production build and `git diff --check`. Source review confirmed the 60px header plus safe area and 16px grid offset; native visual verification remains unavailable because the browser connection is down.

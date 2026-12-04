# Library Games

Short, fun learning games for kids: memory, reflexes, words, focus, maths, reading, typing and more.
The home screen is a painted storybook launcher with swipeable pages and movable game bubbles. Each game is a small scene played in short stages without a clock,
adapts its difficulty to the player, and gives stickers for an album.
A new small game is added every day.

## Run it

```
npm install
npm run dev       # http://localhost:5173
npm test
npm run build     # output in dist/, deployable as a static site (e.g. Vercel)
```

## The book launcher

On app load, the storybook opens with a hinged cover and turning pages before revealing the games. Skip opens the launcher immediately; reduced-motion preferences bypass the animation. Returning from a game or the album keeps the book open.

Tap a game bubble to play. Swipe horizontally or use the page controls to browse. Hold a bubble to enter Arrange mode; drag games to a new place, or dwell at a page edge to move between pages. Arrange is also available from More; arrow keys reorder a focused game while editing. Done (or Escape) exits editing. The layout and current page are saved locally, separately from game progress and stickers.

Each bubble has a small skill-category glyph. Pages show twelve positions for glassy game bubbles in a centered grid. Empty positions accept drops and remain empty when a game moves away; the saved layout preserves these gaps. Bubble size adapts to the available width and height. Returning from a game restores the book page. Older adventure navigation links return to the book; game links remain usable.

## How it's built

- Vite + React + TypeScript, plain CSS, no backend. Progress is saved in the browser (localStorage).
- Sound effects use Web Audio; recorded English/Hungarian ElevenLabs dialogue is served from local MP3 assets, with browser speech fallback.
- Installable on a phone (web app manifest).
- `src/kit`: shared building blocks (game frame, timers, sounds, progress, UI pieces).
- `src/games/<id>`: one folder per game, listed in `src/games/registry.ts`.
- `src/i18n`: English and Hungarian, selectable from the launcher and game headers.

See [ADDING_A_GAME.md](ADDING_A_GAME.md) to add a game and [GAME_IDEAS.md](GAME_IDEAS.md) for what's next.

## Credits

- Flag emojis on Windows come from the "Twemoji Country Flags" font of
  [country-flag-emoji-polyfill](https://github.com/talkjs/country-flag-emoji-polyfill) (code MIT). The flag art is
  [Twemoji](https://github.com/twitter/twemoji), © Twitter, Inc. and other contributors, licensed
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Animal sound credits: `src/games/animal-sounds/sounds/CREDITS.md`.

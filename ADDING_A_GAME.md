# Adding a game

Every game is one folder in `src/games/<id>/` plus one line in `src/games/registry.ts`.
Every game is a scene in the storybook world (see "Scene games"): no timer, no score, no intro card. The shared kit
handles the room, the character, the stage's stars, the sticker at the end, levels and the place on the map.

## Who it's for

Kids (roughly 5 to 11). Big buttons, drawn sticker icons and emoji, bright colours, short words, friendly feedback.
Never punish: a mistake costs nothing, the character shakes its head with a soft sound and the task can be tried again.

## The fun checklist (every game must pass)

1. **A scene, not a quiz**: `scene: true`, `<SceneShell>` and `useStage()`; the board is an object in the room.
   Read "Scene games" before writing any code.
2. **Short stages with a goal**: a handful of tasks (three stories, six clocks, one board), about a minute. No
   clock, no score, no lives, no combo counter, and no way to lose.
3. **Instant, gentle feedback**: every tap gets a sound and a visual. `stage.good()` and `stage.slip()` play the
   sounds and move the character; add a small `sound.tone()` for steps inside a task.
4. **Adaptive difficulty**: use the `level` prop (1 to 10). Level 1 must be easy for a 5-year-old.
5. **A quiet ending**: the stage ends with a sticker card. One hop, one sound, no confetti or count-up.
6. **Learn in 5 seconds**: the character's speech bubble (`say`) tells what to do in one short sentence; `howTo`
   explains the rules. Include a short `preview` in English and Hungarian for the catalogue. Describe the action in one sentence.
7. **Works on a phone**: touch first (`onPointerDown` for fast taps), fits a 390 px wide screen without scrolling, no hover-only UI.
8. **Plenty of content**: a kid should not see the same question twice in a few rounds. Word, story, country or
   picture lists need at least 20 items available at every level (50+ in total is a good start), and higher levels
   should swap in harder items, not only add them. Add a `content.test.ts` that checks the pool size per level and
   that there are no duplicates, for every language (`describe.each(Object.entries(words))`).
9. **Every language**: the game ships in English and Hungarian. See "Translations" below.

## Folder layout

```
src/games/<id>/
  index.ts      GameDef: meta + strings + load (the Game, loaded on demand)
  icon.tsx      the game's drawn icon (see Icons below)
  Game.tsx      the stage (default export)
  strings.ts    every piece of text, keyed, under `en` and `hu`
  content.ts    word lists, stories, levels (optional, keyed by locale)
  logic.ts      pure rules and scoring (optional but preferred)
  logic.test.ts tests for logic.ts
```

Copy an existing game that is closest to your idea (e.g. `story-order` or `sentence-builder` for a tap-in-order
game, `rhyme-time` for tap-the-answer, `puppy-spots` or `maze-dash` for a drawn board, `sequence-echo` for turn-based).

## The contract

```ts
// index.ts
import { icon } from './icon'

const game: GameDef = {
  meta: { id: 'my-game', skill: 'logic', icon, color: '#ff9f43', added: '2026-10-27', scene: true },
  strings,
  stickers: [{ name: 'sticker.owl', art: owlHappy }, { name: 'sticker.map', art: paintedSticker('🗺') } /* …five in all */],
  album: place, // the game's painted background, e.g. import place from './art/shop.webp'
  load: () => import('./Game'), // never import Game directly: each game is its own download
}
```

`Game` receives `GameProps`:

- `level`: 1..10, from the player's history. Scale speed, size, number range, etc.
- `seed`: use `makeRng(seed)` for every random choice (the daily challenge relies on it).
- `t(key, vars?)`: translates keys from `strings.ts` into the player's language. Never hard-code visible text.
  For language-specific content (`content.ts`), read the language with `useLocale()` and pick `list[locale] ?? list.en`.
- `onFinish({ score, accuracy })`: `useStage(total, onFinish)` calls it for you, exactly once, after the last task.
  `accuracy >= 0.8` raises the level, `< 0.45` lowers it.

## Icons

Every game has a drawn icon in `icon.tsx`, not an emoji, so icons look the same on every phone and match the
chunky toy look. The style is **toy stickers**: flat, bright shapes with a dark ink outline, like the buttons.
The kit (`kit/icon.tsx`, CSS under `/* Game icons */` in `styles.css`) adds the outline and the drop shadow,
so an icon file only lists shapes and colours:

```tsx
import { ink, type GameIcon } from '../../kit/icon'

// Drawn on a 48 × 48 grid, see "Icons" in ADDING_A_GAME.md.
export const icon: GameIcon = [
  ['accent', '#8d6e63', <rect x="29" y="26" width="7" height="19" rx="3.5" transform="rotate(-45 32.5 35.5)" />],
  ['base', '#feca57', <circle cx="20" cy="20" r="15" />],
  ['detail', '#c7ecee', <circle cx="20" cy="20" r="10" />],
  ['shine', '#fff', <path d="M13 19 A7 7 0 0 1 19 13 L19 16 A4 4 0 0 0 16 19 Z" />],
]
```

- **Grid**: 48 × 48, keep shapes inside 3 to 45 so the outline is not cut off. Parts are painted in order, back to front.
- **One object, bold shapes**: draw the thing the game is about (a drum, a monster, a map), as 3 to 6 simple
  shapes. No thin lines and no tiny details: the icon is 38 px on the daily card. Letters only when the game is about letters.
- **Roles**: `base` is the main shape, `detail` sits on top of it (eyes, holes, lights), `accent` is a secondary
  shape beside or behind it (a leaf, a handle, sticks), `shine` is a small white highlight with no outline.
- **Colours**: fixed, bright fills from the shared palette: `#ff6b6b` red, `#feca57` yellow, `#1dd1a1` green,
  `#54a0ff` blue, `#a29bfe` purple, `#ff9f43` orange, `#8d6e63` brown, `#fff` white, `#c7ecee` glass,
  and `ink` for eyes, dots and text lines. The main shape must stand out from the game's own card colour
  (a yellow cheese on a mustard card needs its outline, a blue shape on a blue card does not work).
- Icons always sit on the game colour (cards, daily challenge) and keep a dark outline.
- Check it on the "All games" screen. The registry test checks every game has an icon with valid roles and colours.

## Kit pieces (`src/kit`)

- `hooks.ts`: `useGameLoop(dt => …, running)`, `useTimeouts()`, `useShake()`, `useInterval()`, `useLatest()`.
  (`useCountdown` and `usePops` are from the old timed rounds; do not use them in a new game.)
- `SceneShell.tsx`: `<SceneShell>`, `useStage()`; see "Scene games" below. `places.tsx` holds the rooms and characters.
- `scene.tsx`: `<SceneTool>` is the round drawn button for tools and arrows (undo, restart, hint, mark, listen, up/down/left/right).
- `critters.tsx`: `<Critter kind mood body>` draws small forest animals (owl, bunny, bear, hedgehog, squirrel, mouse, fox) with happy, idle or sad faces; `<CritterGuide>` makes one the scene's character through `<SceneShell guide>`.
- `ponies.tsx`: `<Pony kind mood mane motion>` draws a unicorn, a pegasus or an alicorn from the side, with a mane in any colours; it stands, trots (`walk`) or flies by itself, every part turning on its own joint. `<PonyGuide>` makes one the scene's character. `RAINBOW` holds the rainbow's seven colours in order.
- `things.tsx`: `<Thing id>` draws small storybook things (apple, acorn, fish, star...) to count, sort or line up. Use these instead of emoji.
- `ui.tsx`: `<Pops>`, `<MapStage>`; `<Hud>`, `<TimerBar>`, `<Hearts>` and `<Confetti>` are from the old timed rounds and no game uses them now.
- `sound.ts`: `sound.good(combo)`, `bad`, `pop`, `tap`, `tick`, `win`, `tone(freq, dur)`, `vibrate(ms)`. Real recordings: `preloadClip(url)` + `playClip(url)` (import the file from the game folder; keep clips tiny and list their source and licence in a `sounds/CREDITS.md`).
- `random.ts`: `makeRng(seed)` with `int`, `pick`, `shuffle`, `chance`; `clamp`.
- `MapHuntGame.tsx` + `mapHunt.ts`: a whole "find the place on a blind map" round. A map game only supplies its map,
  places, projection and km bands (see `country-map` and `uk-map`).
- Shared CSS classes in `src/styles.css`: `.game`, `.prompt`, `.choices`, `.choice-btn`, `.big-btn`.
  Game-specific CSS goes at the end of `styles.css` under a `/* <Game title> */` comment, with a short class prefix.
  Use `var(--game-color)` for the game's accent, and `var(--game-text)` when the accent colours text.
  To make something appear, prefer the `popIn` animation (grows from smaller, animates `scale` so a centring
  `translate` stays put). `zoom` starts bigger than the element, so use it only inside a box that clips it.
  An absolutely placed label that moves (`left: …%`) needs `width: max-content`, or it re-wraps as it moves.
- `theme.ts`: colour helpers for game-coloured surfaces. The page has one look. Never hard-code page colours: use the variables at
  the top of `styles.css` (`--bg`, `--ink`, `--muted`, `--card`, `--line`, `--good`, `--bad`, `--good-soft`,
  `--bad-soft`, `--highlight`, `--on-color` for text on coloured buttons, `--press` for button edges).
  Fixed colours are fine inside a game's own scene (a sky, a pond, game pieces); text on a surface that stays
  light uses `--ink-fixed`.

## Scene games

Every game is a scene: a place in the storybook world instead of a quiz round with a clock. It has a drawn room,
a character who says what to do, a short stage with a clear goal, and a quiet ending with a sticker.

- Set `scene: true` in `meta`. The frame (`kit/SceneFrame.tsx`) shows no intro card, countdown, level picker
  or score: only a back button and a favourites heart (top right, keep that corner free) over your scene.
  The level still adapts from the `accuracy` you report.
- A game that can only be played by typing on a keyboard sets `keyboard: true` in `meta`: phones and tablets
  never show it (`shownGames()` in `games/registry.ts`). Keys as an extra shortcut next to on-screen buttons need no flag.
- A round is one **stage**: a handful of tasks (six clocks to read, one board of pairs), no timer and no way to
  lose. Nothing is taken away for a mistake; the task comes again or the stage moves on.
- Wrap the game in `<SceneShell place say stage>` (`kit/SceneShell.tsx`). `place` is the game's region on the map
  (`peaks` maths, `woods` logic and spatial, `lake` memory and focus, `sea` typing and reading, `village`
  language, `meadow` reflexes, `coast` geography): it gives the room, the window and the character. `say` is the
  one short sentence in the character's speech bubble (screen readers hear it, so every message goes there).
  Children are the board, laid on a paper sheet; pass `bare` when the game draws its own field, `fill` when the
  board should take all the room, and `tray` for buttons that belong at the bottom edge. A game with its own host (a fox at a party, a hedgehog
  postman) passes `guide={<CritterGuide kind="fox" />}`; the room stays the place's.
- `useStage(total, onFinish)` keeps the stage: call `stage.good()` when a task is done (it plays the sound, lets
  the character hop and ends the stage after the last one, returning true), `stage.slip()` for a wrong try, and
  `stage.miss()` when a task that cannot be retried went wrong. It calls `onFinish` once, by itself. A game with
  its own bookkeeping can pass `stage={{ done, total, over, mood }}` instead.
- Give the game five `stickers` in `index.ts`, shown as painted stamps in a row across its painted place (`album`, the
  game's own background) in the album. Each is `{ name, art }`: `name` a key in `strings.ts` (English and Hungarian),
  `art` a cut-out from the game's `art/` folder (the character first, in its happy face) or `paintedSticker('🗺')`
  from kit/stickers for things the game has no painting of. The fifth stamp is gold, so make it the special one. They
  are won in order, at most one per finished stage, and spread
  over the levels (`stickerLevel()` in `progress.ts`): the first comes with the first stage, the last only at
  level 10, so the album fills as the player climbs. The end card says at which level the next one waits.
- Make the board an object in the room, not tiles on paper: pass `bare` and draw it (a rug, a pond, a crate, a framed
  picture). Draw the pieces too (`kit/things.tsx` or the game's own SVG). `puppy-spots/Den.tsx` and
  `maze-dash/Garden.tsx` are the models: an SVG picture with a grid of transparent buttons on top.
- **Painted scenes** (`kit/painted.tsx`, first used by `acorn-shop`): a game can use one generated picture-book
  painting as its whole room instead of `SceneShell`. `<PaintedScene views say stage tray>{(view) => …}</PaintedScene>`
  takes a wide and an upright painting (`views`, each with its `focus`, `ground` colour and `sayAt`), shows the one
  shaped most like the screen and scales it so the `focus` box always fits above the tray; characters and things are
  placed on it in that painting's own units with `worldStyle(x, bottom, height)`. Paint goods into the painting
  rather than sticking small cut-outs on it: loose cut-outs look like stickers floating in the air. Art lives in the game's `art/` folder as WebP: the
  background about 1600 × 1000, cut-out characters with a thin cream rim baked in. How the art is made (prompts,
  style text, the Codex command) is in `tools/art/README.md`.
- A painted scene shows `say` on a paper strip at the top, under the progress pips (beside them on a phone held sideways), always in the same place; the painting keeps its `focus` below it. There is no speech bubble: the character's face and hop show how a move went.
- A painted scene's character goes through `kit/cast.tsx`: `<Cast faces={{ idle, blink, happy, sad }} mood={mood} at={{ x, bottom, h }} aspect={w / h} />` breathes, blinks while idle, and hops or shakes for `useMood()`'s `feel('happy' | 'sad')`. A game that keeps its own HTML pieces can lay them in a `.pb-box` in the painting with CSS `zoom` per view (position given in zoomed units).
- A painted character with several colours (`feed-monster`'s monster in four furs) gets every face in every colour
  as its own painted file, recoloured by an image edit of each face; CSS `hue-rotate` also turns cheeks, horns and
  the cream rim, so it is not used for that.
- Look: no outlines, flat painted shapes with one lit and one shaded side, big glossy eyes on characters, the
  `--story` font for numbers and names, `var(--grain)` laid over painted areas. Colours are fixed (a printed
  page), so themes do not apply inside a scene. Endings stay calm: one hop, one sound, no confetti.
- Check the scene on an upright phone (390 × 800) and a wide window: the whole stage fits one screen without
  scrolling. Size square boards with `min(100%, <px>, 100dvh - <px>)`.

The home screen is a map (`src/shell/map`): every skill belongs to a region in `regions.ts`, and every game gets
a star there automatically. A region needs a free spot in its `slots` for each of its games; `regions.test.ts`
fails when a new game does not fit, so add a spot (map units, clear of the drawing) when that happens.

## Translations

The app speaks English (`en`) and Hungarian (`hu`); the EN/HU button is on the map and on the "All games" screen (`?lang=hu` in the address also works).
Every new game must ship both:

- `strings.ts` has an `en` and a `hu` block with the same keys and the same `{placeholders}`. Besides `title` and
  `howTo`, give `aliases`: comma-separated other names parents might type in the search box, in that language, such as
  the generic puzzle type ("queens, star battle, logic puzzle" / "királynők, logikai feladvány"). Generic words only,
  no brand names. Write natural,
  child-friendly Hungarian (tegezés: "Koppints…", "Keresd…"), not word-for-word English. `src/i18n/i18n.test.ts`
  fails if a key is missing.
- Hungarian grammar changes words: avoid gluing suffixes onto placeholders (`{n}-t`), rephrase instead
  ("Pontosan ennyit kérek: {n}!"). When a word must be inflected, add a separate key for that form (see
  `simon-says`: `dog.tap` = "kutyára"). Names that need an article carry it ("az USA", "a Fülöp-szigetek").
- Word, picture, sentence, story or country content gets its own `hu` list in `content.ts`, written for Hungarian
  kids, not translated letter for letter. It needs the same amount per level as English (the fun checklist rule 8),
  and level rules based on word length must still give enough Hungarian words at every level. Accented letters
  (á, é, ő, ű…) are fine; keep text NFC normalised.
- A brand-new language: add `xx.ts` next to `src/i18n/en.ts`, register it in `src/i18n/index.ts`, add `lang.xx`
  to every dictionary, then an `xx` block to every game's `strings.ts` and `content.ts`.

## Before opening a PR

```
npm test          # registry test mounts every game in every language and taps every button
npm run build     # type-check + production build
```

Then play a whole stage in `npm run dev` on a phone-sized window (390 × 800) and a wide one, in English and in
Hungarian, to the sticker card. Check that the game's badge shows on the map in its region. If it isn't fun, change it before shipping.
Finally, move the idea from "Up next" to "Shipped" in `GAME_IDEAS.md`.

# Explorer Valley — optional second region

User misses Puppy Spots and geography games and welcomes another map. Integrate existing games into a finished illustrated second region. Do not change forest's 20 activities/save/finale requirements. Local only, preserve work, no commit/push/deploy. Codex owns product/art review, Claude implements and technically tests. Read CLAUDE.md and ADDING_A_GAME.md.

## Product

Separate route `#/explore` and game route `#/expedition/<existing-game-id>` (or equally unambiguous equivalent). Back/finish returns to the selected station in this region, including after reload. It must never record a forest mission. Independent versioned validated completion set of eight IDs, count optional discoveries, free access from start, replay allowed. Do not infer completion from merely opening game or from another region's progress. Keep normal game history/earned stickers handled by existing GameFrame. Exactly-once completion at onDone; no auto-next unrelated game.

Region selector on every forest view (world AND location) and Explorer view: `Lámpáserdő / Lantern Forest` and `Felfedezővölgy / Explorer Valley`, active state accessible. A callback prop on AdventureMap can navigate; existing review harness/tests continue working if callback optional. Direct region navigation must work without returning to initial screen. Book remains existing way in, the forest exposes new region clearly. No mandatory completion gate or intro modal. Avoid changing all-games chooser's contract unnecessarily.

Four stations (two existing games each), all direct navigation always visible; select station zoom/pan to it in same painting, shows two task choices and one brief helper sentence, select game then explicit Play. Clear title and icon per game from registry. One click to switch any station; one click to switch region. On return restore station/game and show fresh earned discovery politely once, not on every revisit. Finished count 0/8 is distinct from forest 0/20, no confusing combined denominator.

Stations and EN/HU copy:

- `camp`: Kutyusok tábora / Puppy camp — puppy-spots + continent-sort. Intro `Keress helyet a kutyusnak, aztán nézd meg, hol élnek az állatok!` / `Find a place for the puppy, then discover where animals live!`
- `atlas`: Földgömbház / Globe house — blind-map + flag-friends. `Fedezz fel országokat és keresd meg a zászlópárokat!` / `Discover countries and find matching flags!`
- `travels`: Utazók háza / Travellers’ cottage — country-map + uk-map. `Látogassunk el Magyarországra és az Egyesült Királyságba!` / `Let’s visit Hungary and the United Kingdom!`
- `lookout`: Hegyi kilátó / Mountain lookout — river-mountain + capital-match. `Keresd meg a folyókat, hegyeket és fővárosokat!` / `Find rivers, mountains and capital cities!`

Page helper: `Merre induljunk? Válassz egy helyet!` / `Where shall we go? Choose a place!`. Completed feedback `Új felfedezés!` / `A new discovery!`. All-done `Mind a nyolc kalandot felfedezted. Merre menjünk újra?` / `You’ve discovered all eight adventures. Where shall we go again?` No fabricated educational accuracy claims. Translate all UI via src/i18n EN/HU, use registry game titles/howTo.

## Delivered art and placement

`src/shell/adventure/art/explorer-valley-v1.webp`, 1448×1086, opaque warm storybook gouache. Four destinations loop linked by a dry sandy path. No new fake vector scenery or card dashboard as replacement. Reuse FoxGuide, existing registry game icons, theme controls, accessibility and fitting utilities where applicable. New component/modules and separate CSS file keep changes isolated. Other two Claude processes own minigames, kit matching renderer and their own CSS, not adventure/App/i18n. Don't edit games.

Painting percentage coordinates, feet grounded; h percentage of painting height:

- globe marker(26,25), fox(32,38,h13), face left;
- cottage marker(76,26), fox(69,39,h13), face right;
- kennel marker(17,64), fox(32,77,h18), face left;
- lookout marker(81,65), fox(64,77,h18), face right.
- default path junction (49,83,h18).

Use legal path waypoints, NOT a diagonal through grass center or stream: left branch junction→(43,70,h17)→(33,60,h16)→(21,53,h15)→(18,47,h14)→(24,40,h13)→globe stop. Camp connects junction→(38,80,h18)→camp stop. Right branch junction→(60,74,h17)→(68,63,h16)→(75,52,h15)→(70,43,h14)→cottage stop. Lookout connects right branch's (60,74)→lookout stop. Walk along shared branch, concise bounded total travel, perspective heights. Facing movement while walking then face landmark. Short muted ambient motion (leaves/light) and guide breath/blink/walk already available. Don't add constant jumping or mandatory waiting. Play remains available during movement.

Phone390×844: fit painting to useful area, pan camera to helper AND selected landmark, keep journey visible where practical, readable stable station strip and two task buttons/request. No horizontal text overflow or cramped 8-game board. All navigation keyboard accessible, large touch targets, reduced motion supported. Preserve full art ratio and no stretched scenery. Desktop/tablet sees whole illustrated valley with stations. Modal traps only if actual modal; Escape and focus rules if used.

## Verification

Focused tests: route/back/finish including fresh direct expedition reload; foreign/invalid IDs rejected; completion persisted/deduplicated, region isolation and original 20/finale unchanged; all eight games registered; station return restoration; direct region switch from location; EN/HU. One build. Do not run all games/full test suite or browser automation. Codex reviews rendered desktop+phone after implementation. Write `explorer-valley-verification.md`, candid limitations.

## Image provenance

Built-in ImageGen prompt: rich autumn gouache explorer valley, four distinct dry-path-linked destinations at specified composition points (puppy kennel camp, globe observatory, travel cottage, mountain river lookout with postcards/compass), open central clearing, far snowy mountains, no UI/text/characters. Source `exec-d20640d6-e810-4f4b-9112-ca2faa6defee.png` under `/Users/greg/.codex/generated_images/01a23293-5088-7252-a2bc-7ffa238e1a79/`, converted to runtime WebP without replacing old artwork.

# LibraryGames: Lantern World — local product and implementation brief

## 1. Product Overview

Date: 2026-12-01. Greg requests a complete animated storybook world with twenty integrated minigames, a moving helper, quests and free choice. This supersedes the six-game vertical-slice limit, fixed-guide limit and branch/publishing instructions in `lantern-festival.md`. Work ONLY on `adventure/lantern-world-local`, based on `origin/adventure/lantern-festival` at `7aa8331`. No push, remote branch, PR, deployment, production merge or publishing without Greg's approval. Preserve existing untracked folders `.claude/`, `_animal-sounds-src/`, `art-trials/`, `marketing/` and all legacy routes/progress.

Codex owns product direction, art and experiential review. Claude Code owns implementation and technical verification. Neither should silently hand the other's responsibilities back to Greg. Local commits are unnecessary for this iteration. Read CLAUDE.md and ADDING_A_GAME.md.

## 2. Target Users and Core Problem

Children aged approximately 5–8, touch-first on iPad, with phone and desktop support. Existing painted minigames are substantial assets, but a scene with six sequential buttons and a painted static fox is not yet a living world. The child should see where friends live, understand whom to help, choose any game without locks, and see lasting effects of their help. A short playable task always takes priority over reading exposition.

## 3. Value Proposition and Monetization

A calm, coherent, replayable festival adventure using twenty existing games. Each visit helps a resident prepare something tangible. Keep the existing local/offline architecture. No new accounts, services, ads, payments, tracking or monetization work in this scope.

## 4. MVP Scope

Here MVP means the complete twenty-game local release candidate, not another reduced prototype.

### Core user capabilities

- One world entry via the existing book. Keep `#/adventure` compatible.
- Five recognizable locations, each containing four game activities. A world overview connects these locations; entering a location must look and feel like visiting a place, not opening a generic dashboard. Use existing painted game backgrounds for location close-ups when appropriate. Do not place twenty pins on one small painting.
- Two obvious intents: follow the suggested festival quest, or explore/play anything. All twenty games are accessible from the beginning. Never hide free choice behind completion. A compact accessible illustrated chooser is acceptable as a secondary navigation surface, not as the main world.
- A moving fox helper physically travels a short readable path toward the selected location, breathes/blinks while waiting, turns toward the destination, reacts warmly to success, and can be tapped to repeat guidance. Travel is brief (roughly 0.8–1.5s), cancellable, and never blocks navigation. With reduced motion use the same final position and a static pose. Helper never covers an activity or traps input. Reuse existing painted fox faces initially; Codex will provide a matching new asset if needed. Never represent a walking character by shaking the whole background.
- Quest completion is awarded only after real stage completion and once per activity. Free play has its own return context, and must not accidentally advance the next suggested quest merely because its game was played. A freely chosen activity in adventure can count as helping that resident, with the suggested next incomplete activity derived from the completed set. Clearly distinguish world activities from legacy free play.
- Each finished activity contributes one visible preparation to its location. Four complete preparations visibly transform the location; twenty complete activities trigger the festival celebration once, then leave the whole world replayable. No hard reset required.
- Returning from an activity restores the visited location, selected activity and quest/explore mode. Reload restores progress. Old six-mission progress migrates by game identity, preserving its six earned results and finaleSeen semantics without treating six as twenty. Invalid storage is handled safely; unavailable storage still permits a session.

### Exact twenty activities and suggested story order

Use these existing registered game IDs; preserve their mechanics and artwork. Four activities per location, twenty unique games overall. Narrative order is location order then activity order; exploration never locks anything.

| Location | Game ID | Story purpose | Visible preparation |
| --- | --- | --- | --- |
| Post office / village | hedgehog-post | Deliver invitations | lit postbox |
| Post office / village | story-order | Put the invitation story in order | illustrated invitation ribbon |
| Post office / village | opposites | Find matching festival signs | two wooden sign decorations |
| Post office / village | word-families | Sort the guests' name cards | garland of envelopes |
| Acorn market | acorn-shop | Buy supplies | market lantern |
| Acorn market | color-sort | Sort gift colours | baskets of ribbons |
| Acorn market | how-many | Count the picnic supplies | filled hamper |
| Acorn market | even-odd | Arrange paired and spare seats | two bench decorations |
| Rainbow meadow | rainbow-mix | Paint the decorations | painted bunting |
| Rainbow meadow | busy-bees | Help the flower garden | flower glow |
| Rainbow meadow | balloon-pop | Prepare bright party balloons | small balloon bouquet |
| Rainbow meadow | rhythm-copy | Rehearse the festival rhythm | musical pennant |
| River crossing | bridge-builder | Prepare the crossing | bridge lights |
| River crossing | lily-pads | Make a safe pond trail | glowing lily trail |
| River crossing | shadow-match | Find the lantern silhouettes | silhouette lanterns |
| River crossing | maze-dash | Find the route to the party | lit trail markers |
| Lantern hill | forest-feast | Lay the feast for friends | warm cottage windows |
| Lantern hill | animal-sounds | Call the forest friends | friendly animal pennants |
| Lantern hill | clock-catch | Set the festival meeting time | illuminated clock ornament |
| Lantern hill | firefly-night | Light the final lanterns | floating lantern finale |

These are product assignments, not claims that game content already mentions the festival. Add a short bilingual mission lead-in and return reward so the game has narrative context without rewriting twenty mechanics. Keep the minigame title available for recognition.

### System behaviors / acceptance

- One authoritative twenty-activity catalogue shared by world, quests, chooser and progress; no duplicated lists drifting apart.
- Versioned set-based completion, deduplication, strict validation and old v1 migration. Revisiting/replaying, early exit, failure/retry and direct links cannot invent rewards or lose saves.
- All visible copy in EN and HU through existing i18n. Existing audio/speech approach only; no new voice subscriptions. Mute suppresses spoken feedback and effects consistently.
- Calm layered world motion: separate drifting clouds/fireflies/leaves, water shimmer and warm lights, with a modest bounded particle budget. No constant camera bobbing or flashing; stop or simplify nonessential movement under reduced motion.
- Keep forest plate `lantern-forest.webp` intact. Codex may add a clean sibling plate without the painted fox so a separately moving helper does not produce two foxes. Use original as fallback until the clean plate is delivered.
- Narrative hints are one short sentence, one obvious primary action, with listen/repeat available; never require reading a wall of text.
- Each location shows its own four preparations; the world shows aggregate location progress without a twenty-dot toolbar. Festival ending: a short skippable warm sequence, residents/light accents, then free exploration; do not replay automatically after reload.
- Preserve legacy book/list/map/album/privacy/daily routes, game levels, stars and stickers. Game completion contract remains `onFinish`/GameFrame onDone, not timer inference.

### Not in this release

No new minigame mechanics, multiplayer, economy, punishment, countdown pressure, accounts or service infrastructure. No deployment. These exclusions do not reduce the twenty integrated activities, moving guide, quests or exploration requirements.

## 5. Screen Map

1. Existing book: adventure entry and all prior destinations preserved.
2. World overview: painted forest with five place destinations, responsive tools, quest/explore choice, moving helper and a concise current suggestion. Visited places visually retain decorations.
3. Location visit: substantial painted place, four well-spaced activity hotspots, resident/context and local preparation count; back returns to world. Show next suggested activity, completed activities and all other available activities without locks.
4. Mission lead-in: brief integrated resident request, play and back actions; can be a small parchment surface within the location. No repetitive onboarding screen.
5. Existing minigame scene: original mechanics/visuals, contextual back destination; completing a stage returns via existing end card with a clear world return.
6. Return reward: visible change to the place and a happy helper reaction, short sentence and next suggestion; dismissible, no replay duplicates.
7. Festival ending: calm celebration after all twenty, skip/continue exploring, persistent seen flag.
8. Secondary all-activities chooser: twenty activities grouped by location, accessible through explore, with actual localized names and clear return behavior. All selectable on first visit.

## 6. Responsive UX Rules

Prioritize 1024×768 / 1180×820 iPad landscape, also 768×1024 portrait and 390×844 phone. Minimum 48px interaction targets and generous gaps. Keep world controls reachable and unclipped, do not shrink twenty activities into tiny targets. On portrait let the painting occupy the upper region and the short guidance/actions the lower region; location activity list may scroll if needed, but the game board must remain usable. Keyboard focus visible, native buttons, correct dialog focus/escape/return, screen-reader names and live reward announcements. Pointer users and keyboard users can bypass travel. Safe-area padding. No hover-only controls.

## 7. Visual Theme Direction

Retain the richly illustrated autumn forest, friendly orange fox, ochre light, teal shadows, cream parchment and warm gold accents. Existing plate is detailed storybook illustration, not flat vector art; reuse its lighting and textures. Interface is sparse and lets the painting dominate. Place signs and activity props should look like physical objects belonging to the scene. Use existing illustrated thumbnails/pictograms and painted characters, not emoji badges or generic gradient cards. Movement has a narrative reason: fox travels, water ripples, lanterns sway. Decorative motion must remain subordinate to the child's next action.

## 8. AI Designer Brief

Build a finished local twenty-activity festival world for a 5–8-year-old, with Codex artwork/product direction and Claude implementation. Start from the current six-mission forest, preserve all previous product routes and earned progress, and expand it into five visits of four activities each using the exact catalogue above. The child can follow the fox's next request or freely pick any activity from the first visit. Convey the five places visually in the forest, transition into a painted location with four activities, and show tangible local changes after completion. The fox moves independently toward chosen places and responds to the child. Bilingual one-sentence guidance, repeat-audio, clear back controls, no locks or pressure. Twenty real stage completions culminate in a skippable lantern celebration that stays completed across reload. Build desktop/iPad and portrait/phone layouts with reachable large targets and reduced-motion equivalents. Avoid dashboard presentation, a forest hidden by menus, tiny twenty-pin maps, duplicate foxes, cosmetic progress disconnected from games, and placeholder minigames.

## Claude handoff and evidence

Claude: implement this complete scope locally; report blockers before substituting a smaller scope. Keep changes focused on adventure shell, routing, shared completion integration, i18n and associated CSS/tests. Reuse minigames. Run `npm test` and `npm run build`; add meaningful focused checks for twenty unique registered games, migration, persistence/idempotence, free-choice access, routing/return and finale. Perform browser verification at the sizes above if tools permit. Write factual evidence and remaining limitations into `docs/adventure/lantern-world-verification.md`. Do not claim visual/browser testing if it was not done. Do not commit, push, deploy, reset or remove unrelated files. Codex will review the running experience and provide corrections.

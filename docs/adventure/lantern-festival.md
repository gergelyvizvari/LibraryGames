# LibraryGames — Chapter 1: The Lantern Festival
> Historical six-game brief. The current local twenty-game scope, branch and collaboration rules are in [lantern-world-local.md](./lantern-world-local.md). Its instructions supersede this document for the local continuation, including the publishing instructions below. Nothing may be pushed or deployed without Greg's approval.

Product owner Greg approved this direction on 2026-12-01. Codex supplies visual art and product direction; Claude owns all implementation and testing. Baseline: PR #148, claude/storybook-home, commit e44fa57. Work ONLY on adventure/lantern-festival (do not merge to main or alter the existing storybook branch).

## Goal
Deliver a polished, end-to-end playable iPad-first adventure vertical slice for ages 5–8, not a dashboard or a new collection of isolated puzzles. Reuse the existing minigames and their painted backgrounds, preserving their mechanics. Existing book and legacy games must remain accessible. No new infrastructure/services, accounts, analytics, ads, or payments.

## Art and interaction
Use `src/shell/adventure/art/lantern-forest.webp` (1448×1086, 4:3), supplied as a clean background plate by Codex. It includes a friendly orange fox guide (fixed painted character for now), hedgehog post office, river bridge, upper-right acorn shop, meadow with easel, distant cottage and tower. DO NOT regenerate/replace this art. Do not bake UI/text into the art.
Create interactive, accessible HTML buttons with generous touch targets on top of the image, positioned relatively to its actual displayed bounds. Make the 4:3 iPad landscape composition the priority; responsive portrait/phone fallback without cropped inaccessible destinations. Respect safe areas, reduced motion, keyboard and screen-reader labels. Use warm gold subtle glowing map pins with recognizable pictograms, cream parchment dialog/ribbon and tasteful deep teal accents. No generic tile grid, excessive animation, tiny labels or bright candy UI. Ensure actions are clear without reading: pictograms and short instructions, existing spoken audio where available. Do not invent new ElevenLabs clips; fallback to current speech approach if appropriate. Keep both EN and HU.

## Story / mission sequence
Fox asks the child to help forest residents prepare for the Lantern Festival. Begin with the post office, then gradually reveal next available mission; completed missions remain replayable. Keep short sessions and let the child freely exit/resume; not an endless game or pressure mechanic.

| Order | Game ID | Story | Landmark (approximate image % x/y) | Visible world reward |
|---|---|---|---|---|
| 1 | hedgehog-post | Deliver festival invitations | 18 / 43 | warm mail lantern / golden check |
| 2 | acorn-shop | Buy festival supplies | 84 / 36 | shop lights / golden check |
| 3 | rainbow-mix | Paint festival decorations | 84 / 64 | colorful bunting / golden check |
| 4 | bridge-builder | Help make the crossing ready | 46 / 43 | glowing path across bridge |
| 5 | forest-feast | Arrange the friends' feast | 58 / 30 | cozy cottage festive glow |
| 6 | firefly-night | Light the lanterns | 80 / 10 (tower/clearing) | gentle lantern celebration, finale |

Adjust exact positions after visually testing the artwork. Use tasteful runtime decorative overlays for progress (small lights, bunting, fireflies); if a production-quality additional painted state is required, ask Codex to generate it rather than adding low-quality placeholders. Don't obscure artwork with copy or markers. First play can show just one highlighted next mission, completed landmarks can stay softly glowing, future landmarks quiet. A leaf for completed missions, not accumulating on repeat; six total. Final scene congratulates the child, allows replay/return without hard reset. No negative feedback for mistakes.

## User flow / implementation acceptance
- The existing book home has one clear entry ("Adventure" / "Kaland"); dedicated adventure route (e.g. #/adventure) shows the forest. Keep old hub and routes intact.
- Restore chapter state locally across reload, using a dedicated versioned key; robust fallback for invalid/missing state. Returning from the active minigame returns to the adventure, not the old hub; only actual successful completion advances mission (not exit, undo, or retry). Do not change free-play progression logic. Reuse existing game completion contract rather than duplicating minigames. Provide easy navigation back to book.
- Demonstrate all six missions from beginning to finale, repeated play does not grant duplicate leaves, state survives reload, and exit before completion does not unlock. Test bilingual UI and realistic iPad 4:3 dimensions; portrait fallback; test reduced motion, no hover-only interactions, and offline asset loading.
- If the parent area already exists, preserve it without adding tracking/account systems. Parent dashboard and custom character animations are explicitly out of this vertical slice.
- Run existing tests/build and add focused adventure progression tests. Fix any issues created by your changes. Commit only to adventure/lantern-festival and publish/verify a branch preview if practical. Return the preview URL and a short feature/status report to Greg and Codex. Codex evaluates the playable result, not the code.

## Definition of done
The child can enter the adventure, understand the next mission without adult help, complete all six games, see an increasingly festive forest, end on a satisfying calm celebration, and resume/replay. The result should feel like the approved storybook artwork, not a menu with a picture behind it. No merge to production until Greg approves the playable chapter.

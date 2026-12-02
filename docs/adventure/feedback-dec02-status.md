# December 2 feedback — local delivery status

Branch `adventure/lantern-world-local`, base/head `7aa8331`. All changes remain local/uncommitted; no push/deploy. Original work and user saves preserved. Codex product/art/native review; Claude programming/technical verification. Routine followups used Haiku; focused interaction/routing corrections used Sonnet.

## Named game changes

| Feedback | Local implementation |
|---|---|
| Shadow animals vector | Shared painted7-animal/16-object bitmap atlas renderer, accurate same-source silhouettes, explicit cell clipping |
| Static mouse / inconsistent maze | Directional down-facing sprite angles corrected, brief movement response, painted sand/hedge/timber materials; frame cropped outside playable floor |
| Lily Pad shapes | Same coherent painted matching family replaces Critter/Thing vectors; existing painted pads preserved |
| Fireflies flying backward | Shared lit/unlit inner sprite facing follows horizontal flight direction |
| Forest Feast drag | Tray↔seat, seat swaps, tap alternative, valid target hints, shared global release fallback and cancel cleanup |
| Bees intimidating movement | Mixing retained; all pick-phase targets stationary |
| Colour Sort pouring | Brief lift/tilt/colour stream with transformed source mouth, transferred visual state, input lock, reduced-motion path and StrictMode-safe completion |
| How Many too hard | Beginner1–4 large visible painted objects in separated positions,3 choices, calm cue; wrong answer stays available to recount with explicit Next |
| Hedgehog keyboard | Arrows append program cards, Enter Go, Backspace undo; lock/editable/focused-button guards |
| Opposites red dot | Ambiguous pin removed; existing painted sticker content retained |

Technical evidence: [interaction verification](game-feedback-interaction-verification.md), [art verification](game-art-review-verification.md). Latest interaction pass69 tests/11 files; later focused feast pass8 tests, all passed. Art/maze final14 tests passed. Builds passed at each completed slice. Do not add overlapping suite totals into a fictitious unique count.

## Additional region

Painted Felfedezővölgy / Explorer Valley, `#/explore`: four destinations, eight existing games (`puppy-spots`, `continent-sort`, `blind-map`, `flag-friends`, `country-map`, `uk-map`, `river-mountain`, `capital-match`). Independent versioned0/8 discovery save; forest20/finale untouched. Direct region and station navigation, explicit Play, expedition return routing, latest-target fox journeys along legal painted paths.

Native initial render exposed header stacking and clipped foreground fox. Final code correction now reserves separate70/52/64px valley header rows, uses a dedicated usable-space fit, and reserves122px on forest views with region navigation. Latest focused App/adventure/fit check:93 tests passed, build clean. See [layout evidence](explorer-final-ui-review-corrections.md) and [routing acceptance](explorer-final-acceptance.md). Final native revisit passed desktop and phone header/navigation, EN/HU labels, legal fox routing and expedition return checks; see [native review](native-review-dec02-final.md).

## Codex visual evidence and remaining review

- Added follow-up at Greg's request: ElevenLabs Hungarian/English fox and narrator dialogue, valley guidance/rewards and newly changed spoken instructions. Both language source recordings and a separate HU intro have now been generated with the existing saved voice in the ElevenLabs web editor. All114 exact-text clips are now integrated (57HU+57EN), physical files present, corrected acoustic cuts decoded, voice tests18 passed and build passed. Listening and physical-device acceptance remain. Scope and acceptance are in [next steps](next-steps.md#elevenlabs-narration--added-at-gregs-request-pending).

- Village scale and all4 stops, river all4 stops reviewed at larger view; pond/maze arrivals and camera movement reviewed at390×844 in isolated harness. [Evidence](place-guidance-experience-review.md). Bridge front-rail depth not fully sampled.
- Shadow Match painted mouse/objects and correct silhouette reviewed after clipping fix; Lily Pad painted pieces reviewed desktop. Tiny mushroom gutter artifact subsequently clipped in code.
- Feast tray→seat worked in native desktop review; seated→tray initially stuck. Subsequent technical regression fixes now pass; final native round-trip revisit is still pending.
- Final native checks remain for new-region header/nav at390×844 EN/HU, direct expedition Back, corrected mouse horizontal facing/frame, beginner count visibility, pour/moving-target changes and touch drag release. No full collection replay needed.
- Chrome focus changed to user's other work during review. Availability question sent. A later read-only reconnect confirmed other work still active; no browser action was taken in that session. Native review deferred until available. Never clear storage or manufacture completion to review.

## Art deliverables and prompts

Built-in ImageGen, preserved source assets, new versioned runtime WebP:

- `src/kit/art/matching-v1/animals.webp` — prompt: one4×2 transparent warm gouache atlas, seven full-body forest animals with distinct silhouettes; owl,bunny,bear,hedgehog/squirrel,mouse,fox,empty.
- `src/kit/art/matching-v1/objects.webp` — prompt: one4×4 transparent painted matching atlas, sixteen distinct readable objects; exact row order in [integration brief](game-art-integration-dec02.md).
- `src/games/maze-dash/art/materials-v1.webp` — prompt: one3-cell top-down atlas of sandy path, hedge segment, timber frame; painted autumn forest miniature, genuine transparent outside materials.
- `src/shell/adventure/art/explorer-valley-v1.webp` — prompt: four dry-path-linked destinations in autumn explorer valley, kennel camp/globe observatory/travel cottage/mountain-stream postcard lookout, distant snowy mountains, no UI/text/characters. [Placement/provenance](explorer-valley-brief.md).
- Village/river v2 backgrounds and prompt intent/source originals: [place guidance brief](place-guidance-redesign.md).

No new dependencies or full-game audit introduced. Final native review is evidence still to collect, not a claim made by passing unit tests.

# Greg's scene feedback: scale and meaningful approaches

User found: Hedgehog is giant relative to fox, fox stops seem arbitrary, and river helper barely changes position / never reaches a task across the stream. These are product/art issues; fix the experience rather than merely timer mechanics. Codex owns art/placement, Claude implements/routes/tests. Current local branch, preserve work; no push/commit/deploy and no minigame work/full suite.

## Codex artwork delivered

Built-in ImageGen edited the existing painted backgrounds, preserving original files:

- `art/location-village-scale-v2.webp`: same 1448×1086 scene and prop geometry, hedgehog reduced to ~55% old size with paws on the same window counter. This makes the resident smaller than the foreground guide. Integrate this sibling instead of old village image.
- `art/location-river-paths-v2.webp`: same bridge/props/lilies/lantern rail/maze; new connected dry right-bank approach to the bridge's far end and a dry left-bank path/landing above the lily pond. Integrate this sibling instead of old river image. Existing earned SVG art should still align.

Generated originals remain under `/Users/greg/.codex/generated_images/01a23293-5088-7252-a2bc-7ffa238e1a79/exec-f5144e6d-82a2-4a6a-bfae-1ad06880b309.png` and `exec-57102a6f-3c43-4ae6-bda3-9d8ddcd3ae6f.png`. Runtime siblings are already in the workspace. Prompt intent: reduce only the hedgehog; make clearly connected dry bank paths while keeping prop/bridge composition. No painted fox/UI added.

## Meaningful stopping places

Use separate per-station ground points, connected by the painted path network. Replace the old rule that all visits detour through a single centre, and the river rule keeping every target on the right bank. The two left-bank tasks MUST actually be visited via the bridge when coming from the right. Distinct destination means visibly reaching the selected station's side of the scene; pointing across the entire river is not sufficient.

Coordinates are x/y percent of the 1448×1086 image. Codex selected these from the delivered artwork; actual rendered review decides final acceptance. Character height `h` is percent of painting height, varies by depth on river. Keep other three locations' accepted artwork/placement.

### Village

- Default/central clearing: (49,57), h19.
- hedgehog-post: (43,70), h19 — beside the right end of envelope table, not standing on its top.
- story-order: (76,75), h19 — to the right of the story easel, facing left towards it. This is deliberately distinct from the envelope-table stop.
- opposites: (57,56), h19 — on dirt to the left of signpost.
- word-families: (77,59), h19 — on dirt just below/left of card basket's ledge.

Path forks: central (49,57) → left fork (43,62) → envelope table (43,70); central → sign stop (57,56); central → right fork (73,61) → either basket (77,59) or easel (76,75). Use the right fork to skirt the easel; a diagonal centre→easel stop crosses the painted board. Same-branch moves should not unnecessarily return to centre.

### River — two banks connected only by the bridge

- Default right-bank hub: (61,58), h19.
- bridge-builder: (29,39), h17 — dry ground to the right of planks at the left/near bridge stairs. The planks themselves are around x13–24/y36–42; do not put feet on them.
- lily-pads: (18,59), h19 — new dry left-bank landing just above the lilies. Face toward the pond marker (right). Do not stand in water.
- shadow-match: (66,54), h18 — dry path immediately to the left of the lantern stand, a recognizable separate stop.
- maze-dash: (50,76), h20 — dry foreground path beside the left edge of maze stump, not on its vertical face.

Suggested connected path graph (use named nodes so topology is clear): right hub (61,58,h19); right path (64,46,h16), (66,36,h14), (70,26,h12); far bridge entrance (75,20,h11); bridge deck (62,17,h11), (50,17,h11), (40,21,h12), (30,28,h13); left stairs (25,36,h15); plank stop (29,39,h17). From left stairs, curve along the new left trail through (23,41,h16), (18,48,h17), (15,55,h18) to lily stop (18,59,h19). Right hub branches to lantern stop (66,54,h18), and foreground maze stop (50,76,h20). Connect right-path chain in order through the bridge to left-stairs; never shortcut a cross-bank move through water. Return routes use the same bridge in reverse.

Keep paw anchoring and perspective heights stable. At arrival, face the SELECTED PROP (anchor.x relative to feet.x), not blindly the last direction of travel. The helper should look at what it is introducing. While walking, facing follows the leg.

If needed for believable bridge depth, use an aligned duplicate of the same river background clipped to the front bridge railing/posts as a pointer-inert foreground layer over the moving character; no new flat fake bridge. A candidate front-railing band follows image pixels approximately (548,165)→(714,134)→(938,136)→(1080,193), with the beam's lower edge 15–20px below that and front posts at ~550/175,714/110,940/110. Treat these as artist hints to inspect, not exact test assertions. Preserve earned lights and marker clickability. The guide must look like it uses the deck, not floats over water or walks along a railing.

## Phone camera and non-blocking travel

During a long river crossing, the camera must follow the travelling fox / active path leg. Jumping immediately to the final left-bank prop would hide the bridge crossing. Once it arrives, restore the accepted framing of prop AND fox destination. Keep feet/head in the visible painting as far as the viewport permits; sizes become smaller on the bridge by perspective.

Keep Listen/Play available during movement. For upright low-anchored tasks, the request card currently moves to the top: that would cover the bridge/fox during crossing. Keep the card in the lower safe guidance region while walking (or another clear position), then restore its usual resting placement after arrival. Do not hide or lock Play until walking finishes. No forced journey wait, no auto-launch.

Use distance-aware leg timing with a bounded brief total journey (~1.5–3s for a full bridge crossing, quicker local steps), not 450ms for every node in a 12-node route. Rapid reselect/deselect must continue along the current legal path edge, cancel old timers and reach only the latest destination. A small scene route graph with shortest-path selection is appropriate; avoid a framework/refactor of the unrelated world overview.

## Verification budget

Focused adventure tests/build only. Meaningful checks: all four river stations reachable; opposite-bank routes include bridge path and reverse correctly; village easel approach uses its safe right fork; arrival facing points towards the selected prop; camera follows current movement then destination; rapid reselect cancels; real saves/quest mode unchanged. Do not assert art numbers against identical copied numbers. No minigame playthroughs or full game suite. Codex will visually check village scale/each village stop and both-direction bridge crossing at tablet/phone sizes before accepting. Write concise technical evidence and limitations.

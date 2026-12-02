# Painted matching pieces and maze — Codex handoff

Read CLAUDE.md, ADDING_A_GAME.md and Slice 2 in game-feedback-dec02.md. Local only, preserve existing work/saves, no commit/push. Another Claude Sonnet process owns busy-bees, how-many, forest-feast, firefly-night, color-sort, hedgehog-post and their styles. Do NOT edit those games or their CSS. Scope here: shadow-match, lily-pads, maze-dash, opposites, a small shared matching-art renderer, own focused tests/docs. Put new styling in a separate imported CSS file to avoid concurrent edits in styles.css; for Opposites override only that game's ambiguous pin.

## Delivered art

Built-in ImageGen, inspected by Codex. Runtime WebP assets (alpha preserved):

- `src/kit/art/matching-v1/animals.webp`: landscape exact 4 columns × 2 rows. Reading order owl,bunny,bear,hedgehog,squirrel,mouse,fox,empty. Fullbody neutral painted tokens, tails distinguish silhouettes. Some characters nearly fill their cell: clip exactly and keep display padding at runtime. Do NOT derive head-only animal stickers or keep vector fallback for valid IDs.
- `src/kit/art/matching-v1/objects.webp`: 4×4 cells. apple,cookie,ladybird,berries / flower,balloon,star,pine / leaf,drop,acorn,mushroom / moon,fish,heart,snowball. Each cell same square; use actual image dimensions/relative nested SVG viewBox cropping so no manual image editing is needed.
- `src/games/maze-dash/art/materials-v1.webp`: 3 square cells in one horizontal atlas. First sandy path tile (opaque), second horizontal hedge segment (center third high, rest transparent), third wooden frame border (transparent inside). Use ground tiled or stretched calmly, hedge cell at each closed edge rotated for vertical, timber frame outside maze. Frame center must stay transparent. Inspect dimensions from file metadata; don't assume a pixel number.

Use atlas clipping at render time, not filesystem crop/image editing. A nested SVG with cell viewBox and image width/height covering full atlas is suitable. Keep square display boxes, transparent outside actual shape. Both shadow and coloured shape use the IDENTICAL source clipping; existing .sm-dark brightness(0) should produce accurate alpha silhouette, not a black square. Painted sprite might have faint antialias alpha noise; check before acceptance. No whole-kit Critter/Thing replacement; only these matching games migrate via small shared renderer.

Lily Pad's actual pad is already painted. Preserve pad placement/picture deal and all game rules; replace ALL matching pieces with the shared painted set. Preserve IDs/groups and Shadow exclusion of snowball.

Maze: keep perfect-maze generation, reachable grid and all controls. Mouse asset naturally faces DOWN. Turn smoothly toward actual movement, shortest angular route (avoid full spins crossing +/-180); a blocked move may face direction but must not advance position. Add a modest brief movement response to avoid static sliding, no idle bouncing. Reduce-motion respects preference. Painted hedge walls must remain legible/no false openings, corridor center wide enough for mouse at all supported sizes. Timber framed painted hedge puzzle should resemble the miniature in river scene, not teal flat rectangles. No need to change existing background images unless needed to fit.

Opposites: current Emoji resolves painted stickers already. Remove the ambiguous red-dot ::before pin (or replace with a clearly recognizable physical pushpin); simplest removal is acceptable, preserve cards/meaning/content.

## Checks

Target affected logic tests plus meaningful renderer/movement checks, one build after changes. No full suite, no browser automation (Codex native-browser review owns visuals). Write `game-art-integration-verification.md` with actual evidence and remaining visual concerns. Never claim visual verification from static tests.

## Prompt provenance

Built-in imagegen prompts requested one coherent production sprite atlas each: warm gouache full-body forest family on true transparency with distinct silhouettes; sixteen painted object tokens in exact row order; and top-down forest sand/boxwood/timber materials matching river stump miniature. No labels, props on animals, frames around matching tokens, background/checkerboard. Generated originals: `exec-8eb34aeb-110f-4b2a-85f9-9ef68e3849d9.png`, `exec-5fbcdebc-37cf-41f3-afc2-9185a138f410.png`, `exec-acaa46c9-8e4c-44ef-8752-e264383bfd6b.png` in `/Users/greg/.codex/generated_images/01a23293-5088-7252-a2bc-7ffa238e1a79/`.

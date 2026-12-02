# Lantern World art handoff

Codex, 2026-12-01. Original `src/shell/adventure/art/lantern-forest.webp` remains untouched. New source images were generated with the built-in image generation tool using that original as the visual reference.

Ground-contact correction: the provisional helper coordinates and sizes below failed rendered review. Use [fox-grounding-fix.md](./fox-grounding-fix.md) and the dedicated scene/activity foot positions in `chapter.ts` instead. Prop marker coordinates remain separate from standing positions.

## Earned scene artwork — finish pass

Codex authored 25 transparent SVG overlays in `src/shell/adventure/art/preparations/`: twenty named by exact game ID and five `<location>-complete.svg` garlands. Each is a 1448×1086 canvas aligned to its location painting. These are physical paper/ribbon/lantern decorations with ochre outlines, shaded teal/rose/gold materials and warm light, not button badges. Show only the actual earned activity's layer; four earned items add the scene garland. Do not stretch independently of the painting, intercept pointer input or tint the entire painting. New item may reveal gently once; established items remain still. Ambient movement belongs in separate runtime layers with reduced-motion support.

Artwork: village postbox lantern, story ribbon/invitation, sign bow, envelope garland; market shop lantern, basket ribbons, hamper bow, paired bench bows; meadow bunting, flower lights, balloon-tie pennants, musical pennant; river bridge bulbs, lily glow trail, lantern glow/bow, path flags; hill feast candles, animal-banner bulbs, clock rim/bow, jar/firefly glow. Complete-place assets add overhead flags or light strings without hiding the activity props.

## Runtime assets

All paths relative to `src/shell/adventure/art/`:

- `lantern-forest-clean.webp`: 1448×1086; same composition with only the foreground fox removed, for the independent moving guide. Keep hotspot coordinates aligned to original landmarks.
- `fox-guide-idle.webp`, `fox-guide-blink.webp`, `fox-guide-walk-a.webp`, `fox-guide-walk-b.webp`: 631×623 transparent cells, consistent canvas size. Idle/blink in first row, walking phases in second. Face toward right; mirror the entire guide container for leftward travel. Do not recrop frames independently (feet would jump). Use `object-fit: contain`; reserve the complete image box. The feet baseline is approximately 92% of cell height; foreground idle height should be around 24–30% of the world image height and diminish toward distant places. These are character animation assets, not UI illustrations.

PNG source siblings `lantern-forest-clean.png` and `fox-guide-atlas.png` are retained for future art work, not imported into runtime. WebP compression: background quality 88, characters quality 90 with alpha retained. Atlas split using cwebp crop. Idle/blink use y=0; walk frames use y=580 instead of 623 to align their feet to approximately 575px in the 623px canvas.

## Art review

The clean plate preserves the post office, stream/bridge, market, cottage, tower and easel. The reconstructed foreground path is open for travel. The new fox retains orange fur, cream tail tip and the dark teal satchel with yellow leaf. Blink and two walking phases are provided; cycle actual walk frames rather than only translating an idle sticker. Some fine edge texture remains from generation and must be assessed against the forest at rendered size. Keep narrative elements warm and restrained. No additional services or generated voice assets.

## Implementation note

These files are ready now. Use the clean background plus exactly one separate fox. A moving fox over the old plate would visibly duplicate the main helper and fails the experiential review.

## Five painted location visits (delivered after first implementation pass)

`location-village.webp`, `location-market.webp`, `location-meadow.webp`, `location-river.webp`, `location-hill.webp` are new finished 1448×1086 backgrounds, compressed at quality 88. Match original detailed forest style. No UI/text/fox baked in. These supersede the fallback suggestion to reuse game plates for visits. Use `contain`-style framing or a correctly transformed 4:3 world so all activity stations remain reachable. Never cover them with a generic central menu. A small lower parchment guidance/action surface and a secondary list for accessibility/quick choice are appropriate.

Each image was visually reviewed at generation. Activity anchor coordinates below are approximate percentages of the image (x/y); use clear 48–64px markers adjacent to the prop, rather than covering its identity. Adjust after rendering at iPad and phone size. Selection should reveal its localized request and a single Play action. Completed stations get a warm light/decoration, active one a gentle focus cue.

| Place | Activity | Painted prop | Suggested marker x/y |
| --- | --- | --- | --- |
| village | hedgehog-post | envelope sorting table, lower left | 22 / 63 |
| village | story-order | three blank story cards on easel | 58 / 70 |
| village | opposites | opposing wooden direction signs | 65 / 35 |
| village | word-families | name-card basket on right | 87 / 42 |
| market | acorn-shop | fruit/acorn counter, lower left | 22 / 62 |
| market | color-sort | three ribbon baskets, middle left | 25 / 38 |
| market | how-many | picnic hamper, lower right | 81 / 71 |
| market | even-odd | pair of benches, middle right | 82 / 46 |
| meadow | rainbow-mix | rainbow easel, lower left | 18 / 63 |
| meadow | busy-bees | beehive, middle left | 19 / 27 |
| meadow | balloon-pop | balloon bouquet, upper right | 83 / 25 |
| meadow | rhythm-copy | drum on log stage, lower right | 81 / 60 |
| river | bridge-builder | bridge/plank basket, upper left | 23 / 31 |
| river | lily-pads | lily pond, lower left | 19 / 72 |
| river | shadow-match | silhouette lantern rail, middle right | 83 / 38 |
| river | maze-dash | hedge maze on stump, lower right | 78 / 68 |
| hill | forest-feast | feast table, lower left | 22 / 69 |
| hill | animal-sounds | animal pennants, middle left | 18 / 41 |
| hill | clock-catch | clock on stump, middle right | 84 / 38 |
| hill | firefly-night | lantern basket/firefly jar, lower right | 80 / 72 |

Helper standing position for location close-ups: quiet central ground around x=48%, foot y=80%, height approximately 24%. Keep helper away from station markers and the bottom guidance surface. Overview guide uses a smaller size for distant places. These location images show the activity props before earned decorative overlays; completing tasks should change light/decorations rather than revealing a completely absent station.

## Overview ground-path guidance for the moving fox

Artist review of the original 1448×1086 painting: do not place feet at the building marker coordinates. Recommended foot positions (percent x/y), subject to rendered review:

- Post office: (32.5, 53), near the tree-side path; helper height about 20–23%.
- River / bridge east entrance: (58.7, 47.9), on the dirt beyond the bridge. The point (50,54) is in the stream, not on the path. Helper height about 16–19%.
- Market: (80.8, 47.9), on the shop-front clearing, helper height about 16–18%.
- Meadow: (66.3,63.1), on the winding central path beside the meadow, helper height about 22–25%.
- Hill: (60.1,38.5), on the path in front of the cottage, helper height about 12–15%.

Use a few waypoints between these positions so travel belongs to the landscape. Approximate bridge route from village (in painting pixels): (470,575) → (530,535) → (600,490) → (700,480) → (800,510) → (850,520). East junction (850,520) branches to cottage via (860,460) → (870,418), market via (950,540) → (1030,555) → (1170,520), meadow via (950,540) → (1030,580) → (960,685). Derive reversed routes for returning. Keep total travel brief and non-blocking; in reduced motion show only final position. These are art-placement guidelines, not a requirement to change any minigame mechanics.

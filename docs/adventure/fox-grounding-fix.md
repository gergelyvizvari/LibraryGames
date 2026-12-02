# Fox ground contact — focused correction

Greg's current priority: stop existing minigame testing and focus on the world. Codex visually confirmed the fox floats against the market counter's vertical face and stands on overview rocks. Earlier art coordinates were provisional and are superseded here. Claude Code implements; Codex reviews actual rendering. Local branch only; no commit/push/deploy.

## Required result

The fox's paws rest on the painted dirt, including during walking, idle breathing and direction changes. Activity prop-marker coordinates are NOT standing coordinates. Remove the shared `y=80` / prop-x standing rule. Avoid water, furniture, rocks and foreground UI. Use smaller perspective-appropriate scale and a subtle, tight contact shadow under the paws (not a floating broad glow).

Keep the outer foot anchor stable. Animate/breathe/flip the inner character, so CSS keyframes cannot overwrite positioning or mirroring; scale around the paws. Sprite paw baseline is about 92% of its 623px height; paws lie near 60% of width. Account for asymmetric paw position when mirroring. Align walk frames to the same baseline without editing the source assets. A celebration may briefly hop but must land at its fixed ground point.

## Close-up ground points

All values below are x/y percent of the actual 4:3 painting. Suggested character height 19–20% of painting height (not 24%). These points were selected after looking at all five painted backgrounds. They are independent from prop markers. Default point doubles as the safe intermediate waypoint, so transitions go around foreground furniture. Keep feet on each scene's open ground, do not take a straight shortcut across props. River guide remains on the right bank; selecting lilies does not require walking into water or crossing the foreground stream.

| Scene | Default / hub | Per-activity standing feet |
| --- | --- | --- |
| village | 48/58 | hedgehog-post 43/64; story-order 43/70; opposites 55/54; word-families 72/61 |
| market | 48/62 | acorn-shop 40/64; color-sort 43/51; how-many 64/70; even-odd 64/54 |
| meadow | 48/60 | rainbow-mix 39/63; busy-bees 40/47; balloon-pop 58/47; rhythm-copy 58/68 |
| river | 55/63 | bridge-builder 60/48; lily-pads 48/72; shadow-match 60/56; maze-dash 50/69 |
| hill | 51/63 | forest-feast 47/70; animal-sounds 36/55; clock-catch 70/58; firefly-night 63/73 |

## Overview

Current village 32.5/53 stands on rocks. Use village 29/60 (height 15%) on the dirt outside post-office steps. Other candidate feet: river 58.7/47.9 h12; market 80.8/47.9 h12; meadow 66.3/63.1 h16; hill 60.1/38.5 h10. Keep route waypoints on the dirt/bridge, reduce the oversized character. Village-to-river route candidate: 34/60 → 33/55 → 34/50 → 36/48 → 41/46 → 48/45 → 55/46 → river. Reverse as needed; retain other safe branches. Codex will check actual displayed foot contact, rather than accepting coordinates as proof.

## Scope and validation budget

Only fix helper placement/animation and related world data. No minigame edits or minigame playthroughs; no broad test suite. Run one build/type check and existing focused adventure tests if affected. Add a focused test only if it catches a real navigation/route regression; do not test hard-coded art numbers against themselves. Report exact commands/results briefly and files changed. Do not change reward flow or storage.

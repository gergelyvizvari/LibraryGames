# Codex native-browser art review — blocking fixes

Shadow Match native Chrome at 1125px painting width: ALL atlas cells spill out of each matching piece, entire sprite sheets overlap the screen. Existing `.sm-art` and `.lp-art` set `overflow: visible`; new AtlasCell's SVG viewBox DOES NOT clip against that CSS. Fix explicit robust clipping per cell in shared renderer, e.g. outer SVG style overflow hidden plus a clipped inner square viewport, so no unrelated sprite can paint outside. Must retain actual transparent background so silhouette is a SHAPE not rectangle. Both matching games affected, HowMany may consume ObjectArt too. Add meaningful renderer regression for clip/viewport behaviour and tell Codex to visually revisit.

Maze frame: stretching whole border atlas onto high-level grid scales rim thickness with entire maze. At largest grids border may cover edge corridors/mouse/cheese; preserve constant wall/frame thickness relative to cell (nine-slice/cropped strips or put frame beyond playable floor), test largest supported maze visually/geometry. Materials ground repeated leaves should not obscure breadcrumb/route; keep contrast.

Mouse direction: verify rotation around local SVG origin rather than translated shape-bounding-box center causing orbit; goal shadow should remain on ground rather than rotate with body if it looks odd. No idle bouncing.

Native browser confirmed an actual direction bug: starting mouse faces DOWN, click RIGHT moved right but the mouse nose faced LEFT; click DOWN then moved down and nose faces DOWN correctly. The current east/west angles are reversed for a down-facing sprite: east must -90deg, west +90deg, north180deg, south0deg (in browser screen coordinates). Fix this and a meaningful direction test. Current painted maze at mid-level visually fits and resembles a wooden framed hedge puzzle; original lawn background remains, which is acceptable. Do not overcomplicate materials further.

No full test suite, no browser automation. Existing work preserved, local only. These are followups to game-art-integration-dec02.md; record evidence honestly.

# Remaining native-render review evidence

Codex native Chrome after Haiku fixes, desktop1693×1089 content area: valley now renders painting. However all three `.adv-top` bars OVERLAP at the same absolute top. Visible region buttons cover Back and station navigation; Tools share row, progress0/8 nearly illegible dark. Four station pins still display ONLY0/2, no pictograms. Default junction fox's feet clipped by bottom welcome panel (large painting overflows useful area).

Finish valley header layout before acceptance. Prefer explicit `ev-header` wrapper with own controls/region/station rows and measured height reserved in fit; remove reliance on `.adv-top:first-of-type` (it is not first div of root because painting div precedes it). Do not merely make root flex while children remain absolutely positioned by shared adv-top CSS. All rows must be visibly separate, station switch always available, touch targets>=44 and EN/HU labels readable at390. Forest region strip must also reserve space on both view types.

Ensure painting fitting accounts for high header + bottom panel so the low junction/fox feet remain above panel. Full painting on desktop is preferable to clipping foreground fox; existing fitForest was designed for different marker depths. Phone can pan to selected landmark+fox. Do not distort painting ratio; a soft backdrop may fill unused sides. At minimum ensure default junction fox fully visible.

Review blocked temporarily when user's native Chrome moved to other tasks. Async availability question pending. No expedition or minigame completed in Codex review. Real user save observed7/20; do not reset it.

## Concrete layout prescription to avoid another stacking regression

- Valley controls row: scoped `.ev-valley .adv-top` explicitly `position:absolute;top:0;left:0;right:0;height:70px;box-sizing:border-box;z-index:7`. Don't rely on first-of-type.
- Region row: valley AND forest with region callback have explicit strip `position:absolute;top:70px;left:0;right:0;height:52px;box-sizing:border-box;z-index:7`. No unscoped changes to existing adv-top.
- Valley station nav: explicitly `position:absolute;top:122px;left:0;right:0;height:64px;box-sizing:border-box;z-index:7;flex:none`, visible contrast backdrop. Four equal columns, minmax(0,1fr), icon+readable short/wrapped label. Do not retain `flex:1` which expands through painting. All4target>=44px.
- Valley painting starts below186px, ends above measured bottom panel. `fitForest` IGNORES top/bottom for desktop and is WRONG here. Use local fit: desktop contain full1448×1086 within width×(screen.h-186-panelH-8); preserve ratio with centered backdrop. Phone use painting height available room and horizontal pan if wider than screen; contain if narrower. y=186+verticalcentering. Fox feet at83% must stay above panel. Do not mutate shared fitForest globally.
- Forest: onRegion true reserves122px instead of70 for location fit and world phone fit; pass topBar into LocationVisit (default70 preserves harness). Upright top request card must also clear122 header. Region false keeps original70. Strip above painting pointer region must be click-safe.
- Painting station pins should use the station's first registry game icon; count0/2 is secondary badge, not sole visual meaning.

These are final visual fixes; no new features. Test useful-space geometry and CSS header/panel frame through explicit fit helper results, plus existing targeted adventure/App tests and build. Don't claim native screenshot acceptance until Codex can revisit.

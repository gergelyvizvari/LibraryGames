# Greg's navigation correction — direct place switching

Greg observed while reviewing: moving between places is cumbersome because every switch requires returning to the first/overview screen. This is a priority correction to the current finish pass.

Provide direct place switching from EVERY location visit, not only the world overview. Reuse the same five-place strip with actual location pictograms, localized accessible names/progress, current location visibly selected + aria-current. Place it in a consistent, reachable region of the location UI (integrated above the bottom activity choices). All five targets >=48px, fit 390px phone without horizontal hunting; label the selected place clearly. Do not cover the painting's prop markers, fox paws, mission request or Play button. Reserve actual footer/strip height for request placement. Avoid a long stack of full-width navigation buttons.

Also expose a compact All games action inside every location, opening the same grouped chooser. Selecting another location directly must stop previous speech/timers, persist that location, retain quest/explore mode, and show its next incomplete request in quest mode or no selection in exploration. Selecting the current location must not clear the current selected activity or replay reward. Dismissed rewards remain dismissed; an old location's reward never appears at the new location. Back to forest/book remains available, but is not a prerequisite for moving to another place.

In particular, `showReward` must be scoped to the currently visited location: a globally pending `lit` from A must not suppress B's selected request via `selAct && !showReward` when B has no local reward to acknowledge. Test this with the isolated market-reward fixture followed by direct hill navigation.

Codex will visually check meadow → market → hill in a single visit flow and phone layout. Claude owns implementation and one meaningful focused interaction regression test: location A → B without hitting Back, mode preserved, correct context, and current-location tap keeps selection. Reuse the existing navigation/chooser; no duplicated catalogue, minigame edits, full suite or publishing.

## Dec 2 native-browser review

Direct market → hill navigation and reward acknowledgement passed in Hungarian. At 390×844 the new upright panning composition is readable, but the camera follows only the prop anchor: hill's Forest Feast (prop x22, fox foot x47) puts almost the entire fox outside the right edge. When centering a chosen activity, frame BOTH its marker and the fox's destination footprint (use midpoint or bounds of the activity anchor and ACTIVITY_FOX_FEET, clamp to panorama). Keep character and selected prop readable; do not undo the larger upright painting. Verify the wide left/right selections (feast and lily-pads) with the actual viewport. No minigame launch needed. All five place buttons and All games fit on the phone and remain reachable.

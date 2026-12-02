# First-session and reward clarity — scoped product correction

Codex reviewed the actual fresh 0/20 world in Hungarian using the isolated market-empty fixture then Back to world. The main action correctly entered Hedgehog's Post with the first invitation task selected, without launching a minigame. Preserve that working behavior, direct place navigation and all saves. Core issue is communication, not routing.

## Approved copy and behavior

1. Shorten the world intro while naming the first concrete goal:
   - HU: `Ma este Lámpásünnep lesz! Először segítsünk Süninek a meghívókkal!`
   - EN: `Tonight is the Lantern Festival! Let’s help Hedgehog send the invitations.`
   Existing listen action speaks this same short line; do not add a tutorial modal or automatic audio.

2. World quest primary CTA should name its destination, rather than generic Let's go/Indulás. Keep the existing destination pictogram and small layout. Per-location labels:

| Location | HU | EN |
| --- | --- | --- |
| village | Sünihez! | Visit Hedgehog |
| market | A piacra! | To the market |
| meadow | A rétre! | To the meadow |
| river | A folyóhoz! | To the river |
| hill | A dombra! | To Lantern Hill |

All visible text through i18n. Reuse existing location catalogue; no duplicate navigation mapping beyond the localized keys. Keep Explore's free choice behavior and one primary action. Check label wrapping at 390px; do not shrink touch targets.

3. Quest reward acknowledgement when there is another incomplete task at this place: use `Következő feladat` / `Next task`, not generic Go. It still selects that next task; never auto-launch. Preserve existing completed-place/Explore labels and actions.

4. Source inspection found the just-earned decoration/prop animation tied directly to persistent `lit===game` at both rendering points. Because location remounts on revisiting, a previously acknowledged item can replay its reveal without a new completion. Tie the fresh/reveal classes to the actual pending local reward (`rewardHere`) as well. Earned artwork/checks remain visible after acknowledgement. No new reward, no progress mutation, no fake replay highlight on a later visit. Confirm with a meaningful component interaction test: reward -> acknowledge -> another place -> return; reveal classes stay off while decoration and completed count remain.

## Work and check boundary

Claude Code programs and technically verifies; Codex owns this copy/product direction and native-browser review. Implement only these small changes in existing adventure shell/i18n/tests. No minigame edits/tests/playthroughs, no refactor, no new assets or services. Run focused adventure tests and one build; update a concise clarity verification note. Preserve all uncommitted local work on adventure/lantern-world-local. No commit/push/PR/deploy.

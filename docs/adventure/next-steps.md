# Lantern World — planned next steps

Updated 2026-12-02. Core local scope is implemented: five places, twenty integrated existing games, quest/explore, direct place switching, earned decorations, animated helper, save migration and celebration. No publishing is authorized.

Current follow-up scope also includes the named minigame corrections and the optional eight-game Explorer Valley. See `feedback-dec02-status.md` for current evidence and remaining native checks; the earlier twenty-game limits below describe their original slices.

## ElevenLabs narration — 114 clips integrated, listening acceptance pending

Extend the existing prerecorded ElevenLabs approach to the finished Lantern Forest and Explorer Valley, in Hungarian and English. Prioritize the fox's introduction, destination/task guidance, rewards, completed-place thanks and finale; include new valley station guidance and changed game instructions (especially beginner How Many and Hedgehog Post) wherever these are actually spoken. Reuse existing recordings where text/voice fits; collect and deduplicate missing lines before generating. Keep UI-only labels unvoiced unless a real spoken interaction calls for them.

Codex owns the final EN/HU script, character/narrator tone and listening review. Claude owns the manifest/clip integration and focused technical verification. Audit `scripts/voice`, `src/kit/voiceClips.ts`, existing `public/voice/en` and `public/voice/hu`, and speech callers before choosing a voice; preserve established voice consistency. The existing pipeline is documented in `scripts/voice/README.md`.

Acceptance: calm, warm, child-friendly pronunciation and consistent volume; correct Hungarian accents and English place names; no overlapping/stale speech on rapid selection or region changes; Listen-again and mute work; mobile audio starts after the required user gesture. Prefer cached local clips for stable dialogue, retaining the existing fallback for unrecorded/dynamic speech. Do not expose provider credentials in the client.

The deduplicated script contains 114 lines (57 per locale), 3,903 plain text characters. Real HU and EN source recordings were generated with the existing LibraryGames szörny voice / Eleven v4 on December 2; 5,457 credits were consumed including pause tags and the reused standalone HU intro. Downloads are preserved locally. All 114 runtime lookups and physical files are now verified; acoustic cuts were corrected and decoded. Pronunciation/listening and physical-device acceptance remain pending. See `elevenlabs-verification.md` for actual evidence. No push or publication is authorized.

## 1. Natural helper motion — completed

Fix the concrete timing/turning/interruption issues documented in `fox-motion-polish.md`. Acceptance is a guide that completes each short ground-path leg, maintains its facing while breathing, and responds naturally when the child changes their mind. Claude owns implementation and focused checks; Codex reviews movement. Existing game mechanics and tests are outside this slice.

Delivered: visit and overview controllers corrected; 103 focused adventure tests, typecheck and build passed. Codex inspected rapid selection changes, left-facing walk and grounded idle arrival in the actual market fixture. Real progress remained 5/20. Evidence: `fox-motion-verification.md` and `fox-motion-experience-review.md`.

## 2. First-session and reward clarity — completed

Review the actual world with isolated fresh/partly prepared/completed states: is the next goal obvious before reading a long explanation, can the child freely choose a place, and can they see what their help changed? Reuse the existing review harness and art proofs. Record concrete findings before commissioning further implementation; do not reopen resolved bugs or play through twenty minigames. Keep the existing five places and twenty games as the scope.

Delivered: shorter first-goal introduction, named destination CTA, explicit next-task acknowledgement, and no repeated fresh-reveal animation for acknowledged decorations. 104 focused tests and build passed. Codex completed the 390×844 EN/HU label-fit check and first-goal/reward acknowledgement review in native Chrome; real progress remained 5/20. Evidence: `entry-reward-experience-review.md` and `entry-reward-verification.md`.

## 3. Local review candidate

Bring the current product/visual and Claude technical evidence into one concise handoff, with the preview URL and explicit remaining device limitations. Native Chrome emulation is not a physical iPad test. Physical touch comfort remains a real-device review item. Publishing, remote pushes and deployment wait for Greg's explicit instruction; local experience work continues without treating that restriction as a gate on local improvements.

Cost boundary: no repeated broad game suite, no speculative refactor, no new services/assets unless an observed product need calls for them. Each implementation slice must have a concrete experiential outcome and a bounded check.

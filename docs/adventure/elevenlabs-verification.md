# ElevenLabs local delivery — December 2, 2026

Branch: `adventure/lantern-world-local`. All work remains local; no commit, push or deployment.

## Delivered

114 actual MP3 clips: **57 HU + 57 EN**, covering the deduplicated canonical script in `elevenlabs-voice-script.json`. Exact locale/game text remains each manifest key. All 114 runtime lookups resolve and all 114 physical files exist. Existing game voice recordings were retained.

Voice: existing saved **LibraryGames szörny**, selected in the authenticated ElevenLabs web TTS editor with **Eleven v4**. Voice ID retained from the repository README: `eD9qmp0FfBvVlw0SfW20`; the ID was not independently re-copied from the live UI. The connected Claude ElevenLabs tools exposed agent management, so generation used the web editor. No API credential, purchase or subscription change was needed.

Three original downloads are preserved under `art-trials/voice/2026-12-02/`:
- `hu-intro-sample.mp3`: canonical standalone intro, 5.33s.
- `hu-batch-v4.mp3`: remaining 56 HU lines, 196.13s.
- `en-batch-v4.mp3`: 57 EN lines, 299.55s.

Existing credits consumed: **5,457** (92,087 → 86,630), including pause tags. No paid regeneration was requested. The first variation was downloaded from each web request.

## Alignment and final cuts

Simple gap-count splitting refused the batches. Local Whisper base recognition supplied word timestamps; Claude implemented global character alignment against the exact canonical ordered script. Per-line character agreement: HU 0.75–1.00, EN 0.96–1.00. This measures recognition alignment, not pronunciation quality.

Acoustic silence boundaries were retained in `alignment-{locale}-{locale}-batch-v4.json`. Codex reviewed two exceptions directly from FFmpeg silence evidence: HU boundary49 has a 0.240227s pause; EN boundary45 has a 3.670408s pause swallowed by the next word timestamp. Their receipts contain the exact source intervals and review explanation.

Codex corrected the 113 batch clips from the original recordings using previous silence end minus 0.08s through next silence start plus 0.12s, with first/last source edges preserved. Each corrected file was fully decoded before replacing its earlier local cut. All intervals are positive and disjoint. Previous cuts are backed up in `before-cut-correction/`; final per-file bounds are recorded in `receipt-acoustic-cut-correction.json`. Total corrected batch duration: 312.52s, plus the separate HU intro.

## Technical evidence

- Claude: voice coverage test **18 passed**; every script text resolves through the runtime map.
- Codex asset audit: **114/114 physical files present**; all 113 corrected batch files and the standalone sample decoded successfully.
- Claude: alignment helper tests passed, including noisy recognition, monotonic refinement, ambiguous silence refusal and acoustic segment bounds.
- Claude: `npm run build` passed. Existing Vite large-chunk warning remains.
- Earlier bounded How Many logic + SceneFrame + voice run: **28 passed**. These overlap the later voice checks; do not add them as unique test totals.
- How Many: distinct compact beginner choices and full-size phone Continue control are implemented.

Claude owns app/script implementation and technical tests. Codex owns canonical dialogue, original generation, review of alignment evidence and final audio asset cuts.

## Remaining acceptance

Codex cannot listen to audio in this session. Technical decoding and recognition evidence do not establish final Hungarian pronunciation, English delivery, warmth or consistent perceived loudness. Listening review and physical-device audio unlock/mute/replay acceptance remain. Browser emulation is not a physical tablet test.

Dynamic/unrecorded speech retains the existing browser fallback. No client-side provider credentials were introduced. No full collection replay or full test suite was run for this audio slice.

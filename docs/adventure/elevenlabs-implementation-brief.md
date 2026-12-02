# ElevenLabs integration — authorized local work

User explicitly authorized proceeding with ElevenLabs audio and existing remaining tasks. Preserve local branch/work/saves. No commit, push, deploy. Codex owns script/tone/listening/visual review; Claude implements and technically checks. Use concise focused work, no whole game suite or unrelated refactor.

## Verified connection limits

`claude mcp list` confirms `claude.ai ElevenLabs` connected. Actual init tool inventory (`/tmp/librarygames-claude-tools-init.jsonl`) exposes72 `agents_*` tools, NO TTS/generate-speech tools. Earlier read-only Haiku discovery invented `creative_generate_speech` and related schemas; do NOT trust that report. Do not use an agent conversation or create account flows/deployments to synthesize clips. No provider key environment variable or local env file was found. User was asked asynchronously to configure `ELEVENLABS_API_KEY` locally or identify actual TTS-capable connection. No credential extraction or OAuth-token reuse. Never print credentials.

Work independently on script/coverage/generation readiness and scene playback while actual generation is blocked. Do not invent files or write missing filenames into runtime manifests.

## Approved script and tone

`docs/adventure/elevenlabs-voice-script.json`: canonical114 EN/HU stable lines (57 per locale), currently all missing, around4k characters. Includes53 narrative/reward/valley lines +4 stable How Many prompts per locale. Text MUST remain exact for runtime matching; spokenText currently equals text. Reuse existing text recordings and skip existing valid files. Do not generate UI-only labels or all historic game dialogue. Dynamic number feedback keeps existing fallback unless exact recorded audio already exists. Hedgehog spoken say is unchanged; its longer keyboard howTo is UI-only, so do not generate unnecessarily.

Existing voice `LibraryGames szörny`, ID eD9qmp0FfBvVlw0SfW20 from README (not yet live verified). Keep voice identity, warm calm child-friendly delivery, correct HU accents, clear EN. No new voice design/cloning. README model `eleven_v4` may be stale: verify actual model capabilities rather than blindly request it.

## Official API evidence checked by Codex

- https://elevenlabs.io/docs/api-reference/text-to-speech/convert — POST `/v1/text-to-speech/{voice_id}`, header `xi-api-key`, JSON `text` and `model_id`, `output_format=mp3_44100_128`, returns actual audio bytes. `language_code` is not supported by multilingual_v2; don't pass it blindly. Only apply supported voice settings.
- https://elevenlabs.io/docs/api-reference/models/list — GET `/v1/models`, verify can_do_text_to_speech, supported languages, maximum_text_length_per_request and rates. Do not assert credit count if unavailable.

## Implement now

1. Minimal resumable local generation/coverage command under scripts/voice, default dry-run with NO network or key required. Use standard library existing runtime, no new package. Read canonical script, compare manifests AND files, deduplicate, report missing counts/characters and existing clips reused. Explicit generation flag with key from server env (or ignored local env if user adds it). Credentials never bundled/client exposed/logged. No automatic paid retry after an ambiguous network timeout; persist successful audio atomically and resume skipping valid existing outputs. Fail clearly on401/403/quota, do not loop. Validate actual returned audio (content type/nonempty/ffprobe when available) before adding mapping. Preserve existing manifests and hashes; append new entries, rebuild `src/kit/voiceClips.ts` with existing build_map pipeline only after real audio exists. Avoid overwriting existing clips. Don't actually generate until credential/TTS capability is available.
2. Coverage evidence should distinguish PREPARED vs GENERATED vs LISTENED; no mock clips/fake success. Keep script source keys matched to current EN/HU strings (test catches drift). README documents exact run/resume command and current model/voice validation requirement. Include credit/character estimate, not guessed money.
3. Wire stable valley helper/selected-station guidance, discovery and all-done feedback into existing `speak`/`stopSpeaking` calls, respecting mute and first gesture; fox remains replay control. Forest finale/thanks/place-ready should be reachable through existing spoken flow without overlapping reward and finale. On region/location changes cancel stale narration, do not change the entire legacy game's queue contract. Ensure any unrecorded clip falls back as now until generated. Avoid introducing surprise browser autoplay; gesture-based station choice/replay is appropriate.
4. Focused tests: dry-run no API calls; script exact-key drift EN/HU, missing file not treated as recorded; successful generated file only maps after validation, resume skips successful outputs; scene mute/replay/navigation stale speech cleanup; reward/finale speak once with StrictMode and fresh return. Mock network/audio, no live paid calls for tests. Run explicit voice + affected adventure tests, then npm run build once. No full suite.

Write concise `elevenlabs-verification.md` with actual test evidence, exact missing generation dependency and remaining listening review. Update voice README honestly. Do not mark audio delivered until actual114 audio files are present and coverage passes. Codex will listen when files exist; do not claim listening from ffprobe.

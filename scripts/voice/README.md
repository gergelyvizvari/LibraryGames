# Voice lines

The monster's recorded lines (public/voice/<locale>/) were made with ElevenLabs, voice "LibraryGames szörny"
(id eD9qmp0FfBvVlw0SfW20, model eleven_v4). `lines.py` lists each batch: the text as the game shows it, and how it
is spoken (numbers as words). Each batch is generated as one take with `[long pause]` between lines; `split.py`
cuts it at the pauses into one small mp3 per line and writes the text → file map for `src/kit/voiceClips.ts`.
English lines are in `en/lines.py` (run split.py from a folder holding that lines.py and the takes).
Lines without a file (names typed by the child, star counts) fall back to the browser's speech.

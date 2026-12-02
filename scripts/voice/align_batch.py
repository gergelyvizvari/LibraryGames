#!/usr/bin/env python3
"""
scripts/voice/align_batch.py

Transcript-to-canonical alignment using Whisper word timestamps.
Finds exact split boundaries between batch lines using real speech evidence.

Steps:
  1. Transcribe <audio> with word-level timestamps (openai-whisper base multilingual)
  2. Align each canonical line's words against the transcript word stream
  3. For each boundary, record the gap between last word of line N and first word of line N+1
  4. Write an alignment receipt to art-trials/voice/2026-12-02/
  5. If all boundaries have strong word-match evidence (default), print split commands for import_batch.py

Usage:
  python3 scripts/voice/align_batch.py <audio> <batch_json>
  python3 scripts/voice/align_batch.py <audio> <batch_json> --models-dir /path/to/models
  python3 scripts/voice/align_batch.py <audio> <batch_json> --import   # also split & import

Env:
  WHISPER_MODELS=/path   model cache dir (default: /private/tmp/librarygames-stt-models)
  FFMPEG=/path           ffmpeg binary (for pre-convert to WAV; falls back to system ffmpeg)
"""

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
RECEIPTS_DIR = ROOT / "art-trials" / "voice" / "2026-12-02"
MANIFEST_DIR = Path(__file__).resolve().parent
VOICE_PUBLIC = ROOT / "public" / "voice"
DEFAULT_MODELS_DIR = Path("/private/tmp/librarygames-stt-models")
DEFAULT_STT_TOOLS = Path("/private/tmp/librarygames-stt-tools")


def ffmpeg_bin() -> str:
    return os.environ.get("FFMPEG", "ffmpeg")


def run(cmd: list[str], **kw) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


# ---------------------------------------------------------------------------
# Text normalisation for fuzzy matching (not used for manifest keys)
# ---------------------------------------------------------------------------

def norm_word(w: str) -> str:
    """Lower, strip accents, strip punctuation — for alignment comparison only."""
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) not in ("Mn", "Po", "Ps", "Pe"))
    return w.strip()


def tokenize(text: str) -> list[str]:
    """Split on whitespace and punctuation, return normalised tokens."""
    return [norm_word(t) for t in re.split(r"[\s\-–—]+", text) if t.strip()]


def match_score(canonical_tokens: list[str], whisper_tokens: list[str]) -> float:
    """Fraction of canonical tokens found (in order) in the whisper token sequence."""
    if not canonical_tokens:
        return 1.0
    wi = 0
    matched = 0
    for ct in canonical_tokens:
        while wi < len(whisper_tokens):
            if whisper_tokens[wi] == ct:
                matched += 1
                wi += 1
                break
            wi += 1
    return matched / len(canonical_tokens)


# ---------------------------------------------------------------------------
# Audio pre-convert to WAV (Whisper reads WAV best via ffmpeg)
# ---------------------------------------------------------------------------

def to_wav(audio: str, ffmpeg: str) -> str:
    """Convert audio to 16kHz mono WAV in a temp file. Returns path."""
    tmp = tempfile.mktemp(suffix=".wav")
    r = run([ffmpeg, "-y", "-loglevel", "error", "-i", audio,
             "-ar", "16000", "-ac", "1", "-f", "wav", tmp])
    if r.returncode != 0 or not Path(tmp).exists():
        raise RuntimeError(f"WAV conversion failed:\n{r.stderr[-300:]}")
    return tmp


# ---------------------------------------------------------------------------
# Whisper transcription
# ---------------------------------------------------------------------------

def load_wav_as_array(wav_path: str):  # returns np.ndarray float32 at 16kHz
    """
    Read a 16kHz mono WAV (PCM s16le) into a float32 numpy array.
    Avoids requiring 'ffmpeg' on PATH (whisper's load_audio hardcodes it).
    """
    import struct
    import wave
    import numpy as np

    with wave.open(wav_path, "rb") as wf:
        assert wf.getframerate() == 16000, f"Expected 16kHz, got {wf.getframerate()}"
        assert wf.getnchannels() == 1, "Expected mono"
        raw = wf.readframes(wf.getnframes())

    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    return samples


def transcribe(wav_path: str, language: str, models_dir: str) -> list[dict]:
    """
    Transcribe with openai-whisper base model.
    Returns list of word dicts: {word, start, end, probability}.
    """
    stt_tools = str(DEFAULT_STT_TOOLS)
    if stt_tools not in sys.path:
        sys.path.insert(0, stt_tools)

    import whisper  # type: ignore

    model_kwargs = {}
    if models_dir:
        model_kwargs["download_root"] = models_dir

    print(f"  Loading Whisper base model (this may take a moment)…")
    model = whisper.load_model("base", **model_kwargs)
    print(f"  Loading WAV samples…")
    audio_array = load_wav_as_array(wav_path)
    print(f"  Transcribing [{language}]…")
    result = model.transcribe(
        audio_array,
        language=language,
        word_timestamps=True,
        verbose=False,
    )

    words: list[dict] = []
    for seg in result.get("segments", []):
        for w in seg.get("words", []):
            words.append({
                "word": w["word"].strip(),
                "start": w["start"],
                "end": w["end"],
                "prob": w.get("probability", 1.0),
            })
    return words


# ---------------------------------------------------------------------------
# Alignment
# ---------------------------------------------------------------------------

MIN_MATCH = 0.60  # fraction of canonical chars that must match in transcript

def normalize_alpha(s: str) -> str:
    """Normalize to lowercase alphanumeric only (no accents, no punctuation)."""
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if c.isalnum())


def levenshtein_align(canon_text: str, trans_text: str) -> tuple[list[tuple[int, int]], int, int]:
    """
    Global character-level Levenshtein alignment with traceback.
    Returns (traceback_pairs, canon_len, trans_len) where:
      - traceback_pairs: list of (canon_idx, trans_idx) for diagonal moves (matches)
      - canon_len, trans_len: lengths for reference
    Traceback pairs preserve order and represent exact character matches.
    """
    m, n = len(canon_text), len(trans_text)
    # DP table: dp[i][j] = edit distance for canon_text[0:i] vs trans_text[0:j]
    dp = [[0] * (n + 1) for _ in range(m + 1)]

    # Initialize first row and column
    for i in range(m + 1):
        dp[i][0] = i
    for j in range(n + 1):
        dp[0][j] = j

    # Fill DP table
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if canon_text[i - 1] == trans_text[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]  # match, no cost
            else:
                dp[i][j] = 1 + min(dp[i - 1][j],      # delete from canon
                                   dp[i][j - 1],      # insert into canon
                                   dp[i - 1][j - 1])  # substitute

    # Traceback to find exact matches (diagonal moves only)
    pairs = []
    i, j = m, n
    while i > 0 and j > 0:
        if canon_text[i - 1] == trans_text[j - 1]:
            pairs.append((i - 1, j - 1))
            i -= 1
            j -= 1
        elif dp[i - 1][j - 1] <= dp[i - 1][j] and dp[i - 1][j - 1] <= dp[i][j - 1]:
            i -= 1
            j -= 1
        elif dp[i - 1][j] <= dp[i][j - 1]:
            i -= 1
        else:
            j -= 1

    pairs.reverse()
    return pairs, m, n


def align(lines: list[dict], words: list[dict]) -> list[dict]:
    """
    Character-level Levenshtein DP alignment.
    For each line, determine which transcript words correspond to it.
    Returns list of dicts per line:
      {text, start, end, word_start, word_end, match_score, boundary_gap}
    boundary_gap = silence between this line's last word and next line's first word (None for last).
    """
    n = len(lines)
    nw = len(words)

    if nw == 0:
        raise ValueError("No words to align")

    # Build character mappings: index -> line_idx for canonical, index -> word_idx for transcript
    canonical_text = ""
    canon_to_line = {}  # char index -> line index

    for line_idx, line in enumerate(lines):
        text_norm = normalize_alpha(line["text"])
        for char_idx in range(len(text_norm)):
            canon_to_line[len(canonical_text) + char_idx] = line_idx
        canonical_text += text_norm

    transcript_text = ""
    trans_to_word = {}  # char index -> word index

    for word_idx, word in enumerate(words):
        word_norm = normalize_alpha(word["word"])
        for char_idx in range(len(word_norm)):
            trans_to_word[len(transcript_text) + char_idx] = word_idx
        transcript_text += word_norm

    # Run character-level Levenshtein DP with traceback
    match_pairs, canon_len, trans_len = levenshtein_align(canonical_text, transcript_text)

    # For each line, collect: which canonical chars matched, which transcript words touched
    line_matched_chars = [0] * n
    line_canon_spans = [[] for _ in range(n)]  # canonical char indices per line
    line_word_indices = [set() for _ in range(n)]  # word indices used per line

    # Build canonical spans per line
    canon_idx = 0
    for line_idx, line in enumerate(lines):
        text_norm = normalize_alpha(line["text"])
        line_canon_spans[line_idx] = list(range(canon_idx, canon_idx + len(text_norm)))
        canon_idx += len(text_norm)

    # Process matches: for each matched character pair, record which line and which word
    for canon_idx, trans_idx in match_pairs:
        line_idx = canon_to_line[canon_idx]
        word_idx = trans_to_word[trans_idx]
        line_matched_chars[line_idx] += 1
        line_word_indices[line_idx].add(word_idx)

    # For each line, determine word_start and word_end (first and last word index)
    line_word_ranges = []
    for line_idx in range(n):
        if line_word_indices[line_idx]:
            word_idx_list = sorted(line_word_indices[line_idx])
            word_start = word_idx_list[0]
            word_end = word_idx_list[-1]
        else:
            # No words matched for this line
            # Find the gap: if there are previous assignments, start after; else 0
            if line_idx > 0 and line_word_ranges[line_idx - 1][1] >= 0:
                word_start = line_word_ranges[line_idx - 1][1] + 1
            else:
                word_start = 0
            if word_start >= nw:
                word_start = max(0, nw - 1)
            word_end = word_start

        line_word_ranges.append((word_start, word_end))

    # Enforce monotonic order: each line's range must come after the previous
    final_word_ranges = []
    min_start = 0
    for line_idx in range(n):
        ws, we = line_word_ranges[line_idx]
        ws = max(ws, min_start)
        if ws > we:
            we = ws
        # Refuse empty spans: if we assign nothing, at least touch one word
        if ws >= nw:
            ws = max(0, nw - 1)
            we = ws
        final_word_ranges.append((ws, we))
        min_start = we + 1

    # Build results
    results = []
    for line_idx in range(n):
        ws, we = final_word_ranges[line_idx]

        # Clamp to valid word indices
        ws = max(0, min(ws, nw - 1))
        we = max(0, min(we, nw - 1))

        a_start = words[ws]["start"]
        a_end = words[we]["end"]

        # Match score: exact matched chars / total chars in this line's canonical text
        canon_chars_total = len(line_canon_spans[line_idx])
        matched = line_matched_chars[line_idx]
        score = matched / canon_chars_total if canon_chars_total > 0 else 1.0

        gap = None
        if line_idx < n - 1:
            next_ws, _ = final_word_ranges[line_idx + 1]
            if next_ws < nw:
                gap = words[next_ws]["start"] - a_end

        results.append({
            "text": lines[line_idx]["text"],
            "word_start": ws,
            "word_end": we,
            "start": a_start,
            "end": a_end,
            "match_score": round(score, 3),
            "boundary_gap": round(gap, 3) if gap is not None else None,
        })

    return results


# ---------------------------------------------------------------------------
# Acoustic boundary refinement
# ---------------------------------------------------------------------------

def detect_silence(ffmpeg: str, audio: str) -> list[dict]:
    """
    Use ffmpeg silencedetect to find silence regions (noise=-40dB, d=0.25s).
    Returns list of dicts: {start, end} (silence intervals in seconds).
    FFmpeg emits silence_start and silence_end on separate lines; zip in order.
    """
    r = run([ffmpeg, "-i", audio, "-af", "silencedetect=noise=-40dB:d=0.25", "-f", "null", "-"])
    if r.returncode != 0:
        return []

    # Parse all silence_start and silence_end values from stderr
    starts = re.findall(r"silence_start:\s*([\d.]+)", r.stderr)
    ends = re.findall(r"silence_end:\s*([\d.]+)", r.stderr)

    # Zip them in order to form silence intervals
    silences = []
    for start_str, end_str in zip(starts, ends):
        silences.append({"start": float(start_str), "end": float(end_str)})

    return silences


def refine_boundaries(alignment: list[dict], words: list[dict],
                     silences: list[dict], duration: float) -> tuple[list[dict], list[int]]:
    """
    Refine text-aligned boundaries to snap to actual silence midpoints.
    Returns (refined_alignment, weak_boundaries) where:
      - refined_alignment: updated alignment with refined boundaries
      - weak_boundaries: list of boundary indices that couldn't be refined (ambiguous/missing silence)

    For each boundary (gap between line N and N+1):
      - Target point: (line[N].end + line[N+1].start) / 2
      - Search window: ±1.5 sec from target
      - Find silence region midpoint nearest to target
      - Enforce: gap > 0.2sec, prefer > 0.35sec, monotonic, unique
    """
    n = len(alignment)
    if n < 2:
        return alignment, []

    refined = [dict(a) for a in alignment]
    weak = []
    chosen_gaps = {}  # line_idx -> (gap_start, gap_end)

    for i in range(n - 1):
        target_time = (alignment[i]["end"] + alignment[i + 1]["start"]) / 2.0
        window_start = max(0.0, target_time - 1.5)
        window_end = min(duration, target_time + 1.5)

        # Find silence regions within search window
        candidates = []
        for sil in silences:
            if sil["end"] <= window_start or sil["start"] >= window_end:
                continue
            gap_width = sil["end"] - sil["start"]
            # Filter: only consider gaps >= 0.35s to avoid tiny intra-word silences
            if gap_width < 0.35:
                continue
            # Midpoint of this silence
            mid = (sil["start"] + sil["end"]) / 2.0
            if window_start <= mid <= window_end:
                dist = abs(mid - target_time)
                candidates.append({
                    "start": sil["start"],
                    "end": sil["end"],
                    "mid": mid,
                    "gap_width": gap_width,
                    "dist": dist,
                })

        if not candidates:
            weak.append(i)
            continue

        # Sort by distance, then prefer wider gaps
        candidates.sort(key=lambda x: (x["dist"], -x["gap_width"]))
        best = candidates[0]

        # Check for ambiguous candidates (similar distance)
        if len(candidates) > 1:
            second_best = candidates[1]
            if abs(best["dist"] - second_best["dist"]) < 0.05:  # too close
                weak.append(i)
                continue

        # Check monotonicity: this gap must not overlap with previous or next
        gap_start = best["start"]
        gap_end = best["end"]

        conflict = False
        if i > 0 and i - 1 in chosen_gaps:
            prev_gap_end = chosen_gaps[i - 1][1]
            if gap_start < prev_gap_end:
                conflict = True
        if i < n - 2 and i + 1 in chosen_gaps:
            next_gap_start = chosen_gaps[i + 1][0]
            if gap_end > next_gap_start:
                conflict = True

        if conflict:
            weak.append(i)
            continue

        chosen_gaps[i] = (gap_start, gap_end)
        refined[i]["boundary_gap"] = round(gap_end - gap_start, 6)
        refined[i]["gap_start"] = round(gap_start, 6)
        refined[i]["gap_end"] = round(gap_end, 6)

    return refined, weak


# ---------------------------------------------------------------------------
# Import after alignment
# ---------------------------------------------------------------------------

AFADE = (
    "silenceremove=start_periods=1:start_threshold=-45dB,"
    "afade=t=in:d=0.01,areverse,"
    "silenceremove=start_periods=1:start_threshold=-45dB,"
    "afade=t=in:d=0.02,areverse,"
    "afade=t=in:d=0.02"
)


def stable_filename(text: str) -> str:
    return hashlib.sha1(text.encode()).hexdigest()[:10] + ".mp3"


def load_manifest(locale: str) -> dict[str, str]:
    p = MANIFEST_DIR / f"manifest.{locale}.json"
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def save_manifest(locale: str, data: dict[str, str]) -> None:
    p = MANIFEST_DIR / f"manifest.{locale}.json"
    p.write_text(json.dumps(data, ensure_ascii=False, indent=" ") + "\n", encoding="utf-8")


def compute_segment_bounds(i: int, n: int, alignment: list[dict], duration: float) -> tuple[float, float]:
    """
    Compute segment start and end times using acoustic gap fields.
    - seg_start: 0 if first line, else previous gap_end - 0.08
    - seg_end: duration if last line, else current gap_start + 0.12

    Requires previous alignment[i-1].gap_end only if i > 0.
    Requires current gap_start only if i < n-1.
    Validates 0 <= start < end <= duration and returns bounds.
    """
    aln = alignment[i]

    # Compute bounds per spec
    if i == 0:
        seg_start = 0.0
    else:
        # Previous line must have gap_end
        if "gap_end" not in alignment[i - 1]:
            raise ValueError(f"Line {i}: missing previous gap_end (required for non-first line)")
        prev_gap_end = alignment[i - 1]["gap_end"]
        seg_start = prev_gap_end - 0.08

    if i == n - 1:
        seg_end = duration
    else:
        # Current line must have gap_start for non-last line
        if "gap_start" not in aln:
            raise ValueError(f"Line {i}: missing gap_start (required for non-last line)")
        seg_end = aln["gap_start"] + 0.12

    # Clamp to valid range
    seg_start = max(0.0, seg_start)
    seg_end = min(duration, seg_end)

    # Validate
    if not (0 <= seg_start < seg_end <= duration):
        raise ValueError(
            f"Line {i}: invalid bounds {seg_start:.3f}–{seg_end:.3f}s "
            f"(duration {duration:.3f}s)"
        )

    return seg_start, seg_end


def import_aligned(
    ffmpeg: str,
    audio: str,
    locale: str,
    alignment: list[dict],
    batch_lines: list[dict],
    out_dir: Path,
    duration: float,
) -> list[dict]:
    """
    Split audio into clips using refined acoustic boundaries (gap_start, gap_end).
    Returns per-line result dicts with status.
    """
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest = load_manifest(locale)
    n = len(alignment)
    new_clips: list[tuple[str, str]] = []  # (tmp_path, dest_path)
    results = []
    prev_seg_end = 0.0  # Track previous segment end for overlap detection

    for i, aln in enumerate(alignment):
        text = batch_lines[i]["text"]
        fname = stable_filename(text)
        dest = out_dir / fname

        # Compute bounds using acoustic gap fields
        try:
            seg_start, seg_end = compute_segment_bounds(i, n, alignment, duration)
        except ValueError as e:
            print(f"  ERROR  {fname}  {str(e)}")
            results.append({"text": text, "file": fname, "status": "error"})
            continue

        # Check for segment overlap
        if seg_start < prev_seg_end:
            print(f"  SKIP   {fname}  segment overlap: start {seg_start:.3f}s < prev_end {prev_seg_end:.3f}s  {text[:55]!r}")
            results.append({"text": text, "file": fname, "status": "skip"})
            continue
        prev_seg_end = seg_end

        # Ensure clip is positive duration
        if seg_end - seg_start < 0.2:
            print(f"  SKIP   {fname}  clip too short ({seg_end - seg_start:.3f}s)  {text[:55]!r}")
            results.append({"text": text, "file": fname, "status": "skip"})
            continue

        if dest.exists():
            print(f"  SKIP   {fname}  {text[:55]!r}")
            results.append({"text": text, "file": fname, "status": "skip"})
            continue

        print(f"  SPLIT  {seg_start:.3f}–{seg_end:.3f}s  {text[:55]!r}")

        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
            tmp = Path(tf.name)
        r = run([
            ffmpeg, "-y", "-loglevel", "error",
            "-ss", f"{seg_start:.3f}", "-to", f"{seg_end:.3f}", "-i", audio,
            "-af", AFADE, "-ac", "1", "-b:a", "128k", str(tmp),
        ])
        if r.returncode != 0 or not tmp.exists() or tmp.stat().st_size < 512:
            tmp.unlink(missing_ok=True)
            raise RuntimeError(f"ffmpeg segment failed for line {i}: {r.stderr[-200:]}")

        new_clips.append((str(tmp), str(dest)))
        results.append({"text": text, "file": fname, "status": "written"})

    if not new_clips:
        print("  No new clips to write.")
        return results

    # Atomically place all clips
    for tmp_path, dest_path in new_clips:
        shutil.move(tmp_path, dest_path)

    # Update manifest only after all clips placed
    for r_item in results:
        if r_item["status"] == "written":
            manifest[r_item["text"]] = r_item["file"]
    save_manifest(locale, manifest)
    print(f"\n  Manifest updated — {len(new_clips)} new clip(s) for [{locale}].")
    return results


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def get_duration(ffmpeg: str, audio: str) -> float:
    r = run([ffmpeg, "-i", audio, "-f", "null", "-"])
    m = re.search(r"Duration:\s*(\d+):(\d+):([\d.]+)", r.stderr)
    if not m:
        raise ValueError(f"Cannot parse duration:\n{r.stderr[-300:]}")
    h, mn, sec = m.groups()
    return int(h) * 3600 + int(mn) * 60 + float(sec)


def main() -> None:
    parser = argparse.ArgumentParser(description="STT-based batch alignment and import.")
    parser.add_argument("audio", help="Batch MP3 file")
    parser.add_argument("batch_json", help="Ordered batch JSON")
    parser.add_argument("--models-dir", default=str(DEFAULT_MODELS_DIR),
                        help=f"Whisper model cache dir (default: {DEFAULT_MODELS_DIR})")
    parser.add_argument("--import", dest="do_import", action="store_true",
                        help="Split and import clips after alignment")
    parser.add_argument("--min-match", type=float, default=MIN_MATCH,
                        help=f"Minimum char-match fraction required (default: {MIN_MATCH})")
    parser.add_argument("--transcript", type=str, default=None,
                        help="Load transcript from JSON instead of running Whisper")
    args = parser.parse_args()

    ffmpeg = ffmpeg_bin()
    batch = json.loads(Path(args.batch_json).read_text(encoding="utf-8"))
    locale: str = batch["locale"]
    lines: list[dict] = batch["lines"]
    n = len(lines)

    print(f"\nSTT alignment — {n} lines, locale={locale}")
    print(f"  Audio : {args.audio}")
    print(f"  Mode  : {'IMPORT' if args.do_import else 'DRY-RUN (align only)'}")

    duration = get_duration(ffmpeg, args.audio)
    print(f"  Duration: {duration:.3f}s")

    # Load or transcribe
    if args.transcript:
        print(f"\nLoading transcript from {args.transcript}…")
        words = json.loads(Path(args.transcript).read_text(encoding="utf-8"))
        print(f"  {len(words)} words loaded.\n")
    else:
        # Pre-convert to 16kHz WAV for Whisper
        print(f"\nConverting to 16kHz WAV…")
        wav = to_wav(args.audio, ffmpeg)
        try:
            words = transcribe(wav, locale[:2], args.models_dir)
        finally:
            Path(wav).unlink(missing_ok=True)

        print(f"  {len(words)} words transcribed.\n")

        # Save new transcript
        stem = Path(args.audio).stem
        transcript_path = RECEIPTS_DIR / f"transcript-{locale}-{stem}.json"
        RECEIPTS_DIR.mkdir(parents=True, exist_ok=True)
        transcript_path.write_text(json.dumps(words, ensure_ascii=False, indent=2) + "\n")
        print(f"  Transcript saved: {transcript_path}")

    alignment = align(lines, words)

    # Detect silence regions and refine boundaries to acoustic reality
    print(f"\nDetecting silence regions…")
    silences = detect_silence(ffmpeg, args.audio)
    print(f"  Found {len(silences)} silence region(s).")

    refined_alignment, weak_boundaries = refine_boundaries(alignment, words, silences, duration)

    # Validate: every line must have min-match score >= 0.70
    MIN_SCORE = 0.70
    weak_scores: list[int] = [i for i, a in enumerate(refined_alignment) if a["match_score"] < MIN_SCORE]
    gaps: list[float] = [a["boundary_gap"] for a in refined_alignment[:-1] if a["boundary_gap"] is not None]

    print(f"\nAlignment summary ({n} lines):")
    for i, aln in enumerate(refined_alignment):
        flag = "W" if i in weak_scores else "B" if i in weak_boundaries else " "
        gap_str = f"  gap→{aln['boundary_gap']:.2f}s" if aln["boundary_gap"] is not None else ""
        print(f" {flag} [{i:2d}] {aln['start']:.2f}–{aln['end']:.2f}s  "
              f"score={aln['match_score']:.2f}{gap_str}  {lines[i]['text'][:45]!r}")

    print(f"\nScore range: min={min(a['match_score'] for a in refined_alignment):.2f} "
          f"max={max(a['match_score'] for a in refined_alignment):.2f}")
    if gaps:
        print(f"Gap range:   min={min(gaps):.2f}s  max={max(gaps):.2f}s  "
              f"median={sorted(gaps)[len(gaps)//2]:.2f}s")

    if weak_boundaries:
        print(f"\nWARNING: {len(weak_boundaries)} boundary/boundaries couldn't be refined to silence:")
        for i in weak_boundaries:
            print(f"  Boundary {i} (after line {i})")

    # Save receipt
    RECEIPTS_DIR.mkdir(parents=True, exist_ok=True)
    stem = Path(args.audio).stem
    receipt_path = RECEIPTS_DIR / f"alignment-{locale}-{stem}.json"
    receipt = {
        "audio": args.audio,
        "batch": args.batch_json,
        "locale": locale,
        "duration": duration,
        "word_count": len(words),
        "lines": refined_alignment,
        "weak_boundaries": weak_boundaries,
    }
    receipt_path.write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + "\n")
    print(f"\n  Alignment receipt: {receipt_path}")

    if weak_scores:
        print(f"\nWARNING: {len(weak_scores)} line(s) below score threshold {MIN_SCORE}:")
        for i in weak_scores:
            print(f"  [{i:2d}] score={refined_alignment[i]['match_score']:.2f}  {lines[i]['text'][:60]!r}")
        if args.do_import:
            print("Refusing to import — fix weak alignments first (inspect receipt).")
            sys.exit(1)
        return

    if not args.do_import:
        print(f"\nAll {n} lines aligned with score ≥ {MIN_SCORE}. Add --import to write clips.")
        return

    out_dir = VOICE_PUBLIC / locale
    print(f"\nImporting clips to {out_dir}…")
    results = import_aligned(ffmpeg, args.audio, locale, refined_alignment, lines, out_dir, duration)
    written = sum(1 for r in results if r["status"] == "written")
    skipped = sum(1 for r in results if r["status"] == "skip")
    print(f"\nDone — written={written}  skipped={skipped}")
    print("Run: python3 scripts/voice/build_map.py")


if __name__ == "__main__":
    main()

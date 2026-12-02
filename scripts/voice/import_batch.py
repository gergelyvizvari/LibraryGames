#!/usr/bin/env python3
"""
scripts/voice/import_batch.py

Safe ordered-batch splitter/importer for ElevenLabs-generated audio.

Modes:
  batch subcommand — split a full batch recording into per-line clips
  clip subcommand  — import a single standalone clip (e.g. the HU intro sample)

Usage:
  # Positional shorthand (batch):
  python3 scripts/voice/import_batch.py <audio> <batch_json>           # dry-run
  python3 scripts/voice/import_batch.py <audio> <batch_json> --import  # write

  # Explicit subcommands:
  python3 scripts/voice/import_batch.py batch <audio> <batch_json> [--import]
  python3 scripts/voice/import_batch.py clip  <audio> <locale> <text>  [--import]

Options:
  --ffmpeg PATH  ffmpeg binary path (overrides $FFMPEG env, falls back to system ffmpeg)
  --out DIR      override public/voice root directory (default: <repo>/public/voice)

Filename convention: sha1(text).hexdigest()[:10] + '.mp3'  (locale-free, matches existing clips)
Manifests: scripts/voice/manifest.<locale>.json  (text → filename)
Receipts : art-trials/voice/2026-12-02/receipt-<locale>-<stem>.json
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
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
VOICE_PUBLIC = ROOT / "public" / "voice"
RECEIPTS_DIR = ROOT / "art-trials" / "voice" / "2026-12-02"
MANIFEST_DIR = Path(__file__).resolve().parent


# ---------------------------------------------------------------------------
# Pure helpers (testable without ffmpeg)
# ---------------------------------------------------------------------------

def stable_filename(text: str) -> str:
    """Stable per-text filename, locale-free — matches existing clip convention."""
    return hashlib.sha1(text.encode()).hexdigest()[:10] + ".mp3"


def parse_duration(ffmpeg_stderr: str) -> float:
    """Extract duration in seconds from ffmpeg stderr."""
    m = re.search(r"Duration:\s*(\d+):(\d+):([\d.]+)", ffmpeg_stderr)
    if not m:
        raise ValueError(f"Cannot parse duration from ffmpeg output:\n{ffmpeg_stderr[-400:]}")
    h, mn, sec = m.groups()
    return int(h) * 3600 + int(mn) * 60 + float(sec)


def parse_gaps(ffmpeg_stderr: str, duration: float) -> list[tuple[float, float]]:
    """Extract inner silence gaps (not at file start/end) from silencedetect output."""
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", ffmpeg_stderr)]
    ends   = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", ffmpeg_stderr)]
    return [(s, e) for s, e in zip(starts, ends) if s > 0.2 and e < duration - 0.1]


def build_segments(
    gaps: list[tuple[float, float]], duration: float
) -> list[tuple[float, float]]:
    """
    Turn n-1 inner gaps into n (start, end) segment pairs with small padding.
    start = gap_end - 0.06s  (keep tail of previous line)
    end   = gap_start + 0.12s  (keep lead of next line)
    """
    seg_starts = [0.0] + [e - 0.06 for _, e in gaps]
    seg_ends   = [s + 0.12 for s, _ in gaps] + [duration]
    return list(zip(seg_starts, seg_ends))


# ---------------------------------------------------------------------------
# FFmpeg wrappers
# ---------------------------------------------------------------------------

def ffmpeg_bin(arg: str | None) -> str:
    if arg:
        return arg
    return os.environ.get("FFMPEG", "ffmpeg")


def _run(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True)


def get_duration(ffmpeg: str, audio: str) -> float:
    r = _run([ffmpeg, "-i", audio, "-f", "null", "-"])
    return parse_duration(r.stderr)


def find_gaps(
    ffmpeg: str, audio: str, n_lines: int, duration: float
) -> list[tuple[float, float]] | None:
    """Try several silencedetect thresholds; return exactly n-1 inner gaps or None."""
    n_needed = n_lines - 1
    for noise, min_dur in [
        ("-40dB", 0.9), ("-40dB", 0.8), ("-40dB", 1.0), ("-40dB", 0.7),
        ("-35dB", 0.5), ("-45dB", 0.5),
    ]:
        r = _run([ffmpeg, "-i", audio,
                  "-af", f"silencedetect=noise={noise}:d={min_dur}",
                  "-f", "null", "-"])
        gaps = parse_gaps(r.stderr, duration)
        if len(gaps) == n_needed:
            return gaps
    return None


# ---------------------------------------------------------------------------
# Manifest I/O
# ---------------------------------------------------------------------------

def load_manifest(locale: str) -> dict[str, str]:
    p = MANIFEST_DIR / f"manifest.{locale}.json"
    if not p.exists():
        return {}
    return json.loads(p.read_text(encoding="utf-8"))


def save_manifest(locale: str, data: dict[str, str]) -> None:
    p = MANIFEST_DIR / f"manifest.{locale}.json"
    p.write_text(json.dumps(data, ensure_ascii=False, indent=" ") + "\n", encoding="utf-8")


def save_receipt(
    audio: str, batch_json: str | None, locale: str,
    results: list[tuple[str, str, str]],
) -> None:
    """Write a receipt JSON to art-trials/voice/2026-12-02/."""
    RECEIPTS_DIR.mkdir(parents=True, exist_ok=True)
    stem = Path(audio).stem
    out = RECEIPTS_DIR / f"receipt-{locale}-{stem}.json"
    data = {
        "audio": str(audio),
        "batch": str(batch_json),
        "locale": locale,
        "clips": [{"text": t, "file": f, "status": s} for t, f, s in results],
    }
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"  Receipt saved: {out}")


# ---------------------------------------------------------------------------
# Clip-level write (atomic)
# ---------------------------------------------------------------------------

AFADE = (
    "silenceremove=start_periods=1:start_threshold=-45dB,"
    "afade=t=in:d=0.01,areverse,"
    "silenceremove=start_periods=1:start_threshold=-45dB,"
    "afade=t=in:d=0.02,areverse,"
    "afade=t=in:d=0.02"
)


def _encode_segment(
    ffmpeg: str, audio: str, start: float, end: float, dest: Path
) -> None:
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
        tmp = Path(tf.name)
    try:
        r = _run([
            ffmpeg, "-y", "-loglevel", "error",
            "-ss", f"{start:.3f}", "-to", f"{end:.3f}", "-i", audio,
            "-af", AFADE, "-ac", "1", "-b:a", "128k", str(tmp),
        ])
        if r.returncode != 0 or not tmp.exists() or tmp.stat().st_size < 512:
            raise RuntimeError(
                f"ffmpeg segment encode failed (rc={r.returncode}):\n{r.stderr[-300:]}"
            )
        shutil.move(str(tmp), str(dest))
    except Exception:
        tmp.unlink(missing_ok=True)
        raise


def _encode_clip(ffmpeg: str, audio: str, dest: Path) -> None:
    """Re-encode a full audio file to mono 128kbps MP3."""
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
        tmp = Path(tf.name)
    try:
        r = _run([
            ffmpeg, "-y", "-loglevel", "error", "-i", audio,
            "-ac", "1", "-b:a", "128k", str(tmp),
        ])
        if r.returncode != 0 or not tmp.exists() or tmp.stat().st_size < 512:
            raise RuntimeError(
                f"ffmpeg clip encode failed (rc={r.returncode}):\n{r.stderr[-300:]}"
            )
        shutil.move(str(tmp), str(dest))
    except Exception:
        tmp.unlink(missing_ok=True)
        raise


# ---------------------------------------------------------------------------
# Batch command
# ---------------------------------------------------------------------------

def cmd_batch(args: argparse.Namespace) -> None:
    ffmpeg = ffmpeg_bin(args.ffmpeg)
    audio: str = args.audio
    batch_path: str = args.batch_json
    do_import: bool = args.do_import

    batch = json.loads(Path(batch_path).read_text(encoding="utf-8"))
    locale: str = batch["locale"]
    lines: list[dict] = batch["lines"]
    n = len(lines)

    out_dir = Path(args.out) / locale if args.out else VOICE_PUBLIC / locale

    print(f"\nBatch import — {n} lines, locale={locale}")
    print(f"  Audio : {audio}")
    print(f"  Batch : {batch_path}")
    print(f"  Mode  : {'IMPORT' if do_import else 'DRY-RUN (inspect only)'}")
    print(f"  FFmpeg: {ffmpeg}")

    duration = get_duration(ffmpeg, audio)
    print(f"  Duration: {duration:.3f}s\n")

    gaps = find_gaps(ffmpeg, audio, n, duration)
    if gaps is None:
        print(f"ERROR: expected {n-1} gap(s) for {n} lines — no threshold matched.")
        print("Refusing to split. Check source audio or batch line count.")
        sys.exit(1)

    print(f"Found {len(gaps)} gap(s) (expected {n-1}) ✓")
    for i, (gs, ge) in enumerate(gaps):
        print(f"  gap {i+1:2d}: {gs:.3f}–{ge:.3f}s  ({ge-gs:.2f}s silence)")

    segments = build_segments(gaps, duration)
    manifest = load_manifest(locale)
    out_dir.mkdir(parents=True, exist_ok=True)

    results: list[tuple[str, str, str]] = []
    planned: list[tuple[int, Path]] = []

    print()
    for i, (line, (seg_start, seg_end)) in enumerate(zip(lines, segments)):
        text: str = line["text"]
        fname = stable_filename(text)
        dest = out_dir / fname

        if dest.exists():
            status = "skip"
            print(f"  SKIP   [{locale}] {fname}  {text[:55]!r}")
        else:
            status = "planned" if not do_import else "written"
            print(f"  {'PLAN ' if not do_import else 'SPLIT'} [{locale}] {seg_start:.3f}–{seg_end:.3f}s  {text[:55]!r}")
            if do_import:
                planned.append((i, dest))

        results.append((text, fname, status))

    if do_import and planned:
        print("\nEncoding segments…")
        failed: list[int] = []
        for i, dest in planned:
            text = lines[i]["text"]
            seg_start, seg_end = segments[i]
            try:
                _encode_segment(ffmpeg, audio, seg_start, seg_end, dest)
                print(f"  OK  [{locale}] {dest.name}  {text[:55]!r}")
            except RuntimeError as exc:
                print(f"  FAIL [{locale}] {text[:55]!r}\n    {exc}")
                failed.append(i)

        if failed:
            print(f"\nERROR: {len(failed)} segment(s) failed — manifest NOT updated.")
            save_receipt(audio, batch_path, locale, results)
            sys.exit(1)

        # All segments written — merge manifest atomically
        for text, fname, status in results:
            if status == "written":
                manifest[text] = fname
        save_manifest(locale, manifest)
        print(f"\nManifest updated — {len(planned)} new clip(s) for [{locale}].")
        print("Run: python3 scripts/voice/build_map.py")

    save_receipt(audio, batch_path, locale, results)

    written = sum(1 for _, _, s in results if s == "written")
    skipped = sum(1 for _, _, s in results if s == "skip")
    planned_count = sum(1 for _, _, s in results if s == "planned")
    print(f"\nDone — written={written}  planned={planned_count}  skipped={skipped}")
    if not do_import:
        print("Add --import to write clips and update manifest.")


# ---------------------------------------------------------------------------
# Single-clip command
# ---------------------------------------------------------------------------

def cmd_probe(args: argparse.Namespace) -> None:
    """Scan many silencedetect thresholds and print inner-gap counts."""
    ffmpeg = ffmpeg_bin(args.ffmpeg)
    audio: str = args.audio
    duration = get_duration(ffmpeg, audio)
    print(f"Duration: {duration:.3f}s\n")

    # Detailed gap-duration histogram at a loose threshold
    r = _run([ffmpeg, "-i", audio, "-af", "silencedetect=noise=-40dB:d=0.1", "-f", "null", "-"])
    raw_starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    raw_ends   = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    inner = [(s, e) for s, e in zip(raw_starts, raw_ends) if s > 0.2 and e < duration - 0.1]
    print(f"Gap duration histogram (noise=-40dB d=0.1, {len(inner)} inner gaps):")
    buckets: dict[str, int] = {}
    for s, e in inner:
        d = e - s
        key = f"{d:.2f}s"
        buckets[key] = buckets.get(key, 0) + 1
    for k in sorted(buckets, key=lambda x: float(x[:-1])):
        print(f"  {k:7s} × {buckets[k]}")
    print()

    # Threshold scan
    for noise in ["-40dB", "-35dB", "-30dB", "-45dB", "-50dB"]:
        for min_dur in ["0.2", "0.3", "0.4", "0.5", "0.6", "0.7", "0.8", "0.9", "1.0"]:
            r = _run([ffmpeg, "-i", audio,
                      "-af", f"silencedetect=noise={noise}:d={min_dur}",
                      "-f", "null", "-"])
            raw_ends = re.findall(r"silence_end: ([\d.]+)", r.stderr)
            raw_starts = re.findall(r"silence_start: ([\d.]+)", r.stderr)
            inner = [(float(s), float(e)) for s, e in zip(raw_starts, raw_ends)
                     if float(s) > 0.2 and float(e) < duration - 0.1]
            print(f"noise={noise:6s} d={min_dur}  raw={len(raw_ends):3d}  inner={len(inner):3d}")
        print()


def cmd_clip(args: argparse.Namespace) -> None:
    ffmpeg = ffmpeg_bin(args.ffmpeg)
    locale: str = args.locale
    text: str = args.text
    do_import: bool = args.do_import
    out_dir = Path(args.out) / locale if args.out else VOICE_PUBLIC / locale

    fname = stable_filename(text)
    dest = out_dir / fname

    duration = get_duration(ffmpeg, args.audio)
    print(f"\nStandalone clip import")
    print(f"  Audio   : {args.audio}")
    print(f"  Duration: {duration:.3f}s")
    print(f"  Locale  : {locale}")
    print(f"  Text    : {text!r}")
    print(f"  File    : {fname}")
    print(f"  Mode    : {'IMPORT' if do_import else 'DRY-RUN'}")

    if dest.exists():
        print(f"  SKIP — {dest} already exists.")
        return

    if not do_import:
        print("  Dry-run: no file written. Add --import to write.")
        return

    out_dir.mkdir(parents=True, exist_ok=True)
    _encode_clip(ffmpeg, args.audio, dest)

    manifest = load_manifest(locale)
    manifest[text] = fname
    save_manifest(locale, manifest)
    print(f"  Written: {dest}")
    print(f"  Manifest updated for [{locale}].")
    save_receipt(args.audio, None, locale, [(text, fname, "written")])
    print("Run: python3 scripts/voice/build_map.py")


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Import ElevenLabs batch audio into voice clips.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("--ffmpeg", metavar="PATH",
                        help="ffmpeg binary (default: $FFMPEG env or system ffmpeg)")
    parser.add_argument("--out", metavar="DIR",
                        help="Override public/voice root directory")

    sub = parser.add_subparsers(dest="cmd")

    pp = sub.add_parser("probe", help="Scan silencedetect thresholds (diagnostic)")
    pp.add_argument("audio", help="Audio file to probe")

    bp = sub.add_parser("batch", help="Split a batch audio file into individual clips")
    bp.add_argument("audio", help="Downloaded batch MP3")
    bp.add_argument("batch_json", help="Ordered batch JSON (voice-batch-en.json etc.)")
    bp.add_argument("--import", dest="do_import", action="store_true",
                    help="Write clips and update manifest (default: dry-run)")

    cp = sub.add_parser("clip", help="Import a single standalone clip")
    cp.add_argument("audio", help="Audio file to import")
    cp.add_argument("locale", help="Locale code (en, hu)")
    cp.add_argument("text", help="Exact display text (used as manifest key)")
    cp.add_argument("--import", dest="do_import", action="store_true",
                    help="Write clip and update manifest (default: dry-run)")

    # Accept positional shorthand without explicit subcommand name:
    #   python3 import_batch.py <audio> <batch_json> [--import]
    argv = sys.argv[1:]
    non_flag = [a for a in argv if not a.startswith("-")]
    if non_flag and non_flag[0] not in ("batch", "clip", "probe"):
        argv = ["batch"] + argv

    args = parser.parse_args(argv)

    if args.cmd == "probe":
        cmd_probe(args)
    elif args.cmd == "batch":
        cmd_batch(args)
    elif args.cmd == "clip":
        cmd_clip(args)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()

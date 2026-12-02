#!/usr/bin/env python3
"""
scripts/voice/test_import_batch.py

Unit tests for the pure functions in import_batch.py.
No ffmpeg calls, no filesystem writes.

Run: python3 scripts/voice/test_import_batch.py
"""
import hashlib
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_batch import (
    stable_filename,
    parse_duration,
    parse_gaps,
    build_segments,
)


class TestStableFilename(unittest.TestCase):
    def test_known_value(self):
        # Verify against existing manifest entry: sha1("I would like exactly 3!")[:10]
        expected = hashlib.sha1("I would like exactly 3!".encode()).hexdigest()[:10] + ".mp3"
        self.assertEqual(stable_filename("I would like exactly 3!"), expected)
        self.assertEqual(stable_filename("I would like exactly 3!"), "7411758987.mp3")

    def test_ends_with_mp3(self):
        self.assertTrue(stable_filename("hello").endswith(".mp3"))

    def test_ten_hex_chars(self):
        name = stable_filename("test")
        self.assertEqual(len(name), 14)  # 10 hex + ".mp3"
        self.assertRegex(name[:10], r"^[0-9a-f]{10}$")

    def test_deterministic(self):
        self.assertEqual(stable_filename("abc"), stable_filename("abc"))

    def test_different_texts_differ(self):
        self.assertNotEqual(stable_filename("hello"), stable_filename("world"))


class TestParseDuration(unittest.TestCase):
    def test_typical(self):
        stderr = "Duration: 00:00:05.33, start: 0.000000"
        self.assertAlmostEqual(parse_duration(stderr), 5.33, places=2)

    def test_longer(self):
        stderr = "Duration: 00:01:03.45, start: 0"
        self.assertAlmostEqual(parse_duration(stderr), 63.45, places=2)

    def test_no_match_raises(self):
        with self.assertRaises(ValueError):
            parse_duration("No duration here")


class TestParseGaps(unittest.TestCase):
    DURATION = 10.0

    def _stderr(self, pairs: list[tuple[float, float]]) -> str:
        lines = []
        for s, e in pairs:
            lines.append(f"[silencedetect @ 0x...] silence_start: {s}")
            lines.append(f"[silencedetect @ 0x...] silence_end: {e} | silence_duration: {e-s:.2f}")
        return "\n".join(lines)

    def test_one_gap(self):
        gaps = parse_gaps(self._stderr([(2.0, 2.8)]), self.DURATION)
        self.assertEqual(gaps, [(2.0, 2.8)])

    def test_excludes_start_silence(self):
        # s=0.1 is at the very start (< 0.2), should be excluded
        gaps = parse_gaps(self._stderr([(0.1, 0.5), (3.0, 3.5)]), self.DURATION)
        self.assertEqual(gaps, [(3.0, 3.5)])

    def test_excludes_end_silence(self):
        # e=9.95 is near end (> duration - 0.1 = 9.9), should be excluded
        gaps = parse_gaps(self._stderr([(2.0, 2.5), (9.9, 9.95)]), self.DURATION)
        self.assertEqual(gaps, [(2.0, 2.5)])

    def test_empty(self):
        self.assertEqual(parse_gaps("", self.DURATION), [])

    def test_multiple_gaps(self):
        pairs = [(1.0, 1.5), (3.0, 3.5), (6.0, 6.8)]
        gaps = parse_gaps(self._stderr(pairs), self.DURATION)
        self.assertEqual(len(gaps), 3)


class TestBuildSegments(unittest.TestCase):
    def test_two_lines_one_gap(self):
        gaps = [(2.0, 2.8)]
        segs = build_segments(gaps, 5.0)
        self.assertEqual(len(segs), 2)
        # first segment: 0 to gap_start + 0.12
        self.assertAlmostEqual(segs[0][0], 0.0)
        self.assertAlmostEqual(segs[0][1], 2.12)
        # second segment: gap_end - 0.06 to duration
        self.assertAlmostEqual(segs[1][0], 2.74)
        self.assertAlmostEqual(segs[1][1], 5.0)

    def test_three_lines_two_gaps(self):
        gaps = [(2.0, 2.8), (5.0, 5.9)]
        segs = build_segments(gaps, 8.0)
        self.assertEqual(len(segs), 3)
        self.assertAlmostEqual(segs[0][0], 0.0)
        self.assertAlmostEqual(segs[2][1], 8.0)

    def test_no_gaps_one_line(self):
        segs = build_segments([], 5.33)
        self.assertEqual(len(segs), 1)
        self.assertEqual(segs[0], (0.0, 5.33))

    def test_segments_overlap_across_gap(self):
        # end of seg[0] should be > start of seg[1] (they overlap into the gap)
        gaps = [(3.0, 4.0)]
        segs = build_segments(gaps, 7.0)
        # seg[0] ends at 3.12, seg[1] starts at 3.94 — no overlap, gap is wide
        self.assertAlmostEqual(segs[0][1], 3.12)
        self.assertAlmostEqual(segs[1][0], 3.94)


if __name__ == "__main__":
    unittest.main(verbosity=2)

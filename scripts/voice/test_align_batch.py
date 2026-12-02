#!/usr/bin/env python3
"""
Focused unit tests for align_batch.py core functions.
Tests character-level alignment, silence detection, and boundary refinement.
"""

import sys
from pathlib import Path

# Add parent to path for imports
sys.path.insert(0, str(Path(__file__).parent))

import align_batch as ab


def test_normalize_alpha():
    """Test character normalization."""
    assert ab.normalize_alpha("Minden barátunknak") == "mindenbaratunknak"
    assert ab.normalize_alpha("segítettél") == "segitettel"
    # Strip accents
    assert ab.normalize_alpha("Lámpásünnep") == "lampasunnep"
    assert ab.normalize_alpha("hello-world!") == "helloworld"
    assert ab.normalize_alpha("123abc") == "123abc"
    print("✓ normalize_alpha")


def test_levenshtein_align_exact():
    """Test Levenshtein alignment with exact matches."""
    canon = "abc"
    trans = "abc"
    pairs, m, n = ab.levenshtein_align(canon, trans)
    assert m == 3 and n == 3
    assert pairs == [(0, 0), (1, 1), (2, 2)]
    print("✓ levenshtein_align_exact")


def test_levenshtein_align_noisy():
    """Test Levenshtein alignment with noise/substitutions."""
    # Canonical: "mindenbar", Transcript: "mindinbar" (1 substitution)
    canon = "mindenbar"
    trans = "mindinbar"
    pairs, m, n = ab.levenshtein_align(canon, trans)
    # Should find most characters matched
    assert len(pairs) >= 7  # 8 of 9 chars should match
    print("✓ levenshtein_align_noisy")


def test_refine_boundaries_single_silence():
    """Test boundary refinement with a single silence region."""
    # Alignment: line 0 ends at 2.0, line 1 starts at 3.0, target=(2+3)/2=2.5
    alignment = [
        {"text": "line0", "start": 0.0, "end": 2.0, "word_start": 0, "word_end": 1,
         "match_score": 0.9, "boundary_gap": 1.0},
        {"text": "line1", "start": 3.0, "end": 5.0, "word_start": 2, "word_end": 3,
         "match_score": 0.9, "boundary_gap": None},
    ]
    words = [
        {"word": "w0", "start": 0.0, "end": 1.0, "prob": 1.0},
        {"word": "w1", "start": 1.5, "end": 2.0, "prob": 1.0},
        {"word": "w2", "start": 3.0, "end": 4.0, "prob": 1.0},
        {"word": "w3", "start": 4.0, "end": 5.0, "prob": 1.0},
    ]
    # Silence from 2.0 to 3.0 (midpoint 2.5)
    silences = [{"start": 2.0, "end": 3.0}]
    duration = 5.0

    refined, weak = ab.refine_boundaries(alignment, words, silences, duration)

    # Boundary 0 should be refined to gap_start=2.0, gap_end=3.0
    assert "gap_start" in refined[0]
    assert refined[0]["gap_start"] == 2.0
    assert refined[0]["gap_end"] == 3.0
    assert len(weak) == 0
    print("✓ refine_boundaries_single_silence")


def test_refine_boundaries_too_narrow_gap():
    """Test that narrow gaps (<0.2s) are marked weak."""
    alignment = [
        {"text": "line0", "start": 0.0, "end": 2.0, "word_start": 0, "word_end": 1,
         "match_score": 0.9, "boundary_gap": 0.1},
        {"text": "line1", "start": 2.1, "end": 5.0, "word_start": 2, "word_end": 3,
         "match_score": 0.9, "boundary_gap": None},
    ]
    words = []
    # Silence only 0.15s wide (too narrow)
    silences = [{"start": 2.0, "end": 2.15}]
    duration = 5.0

    refined, weak = ab.refine_boundaries(alignment, words, silences, duration)

    # Boundary 0 should be marked weak
    assert 0 in weak
    print("✓ refine_boundaries_too_narrow_gap")


def test_refine_boundaries_ambiguous():
    """Test that ambiguous boundaries (similar distances) are marked weak."""
    alignment = [
        {"text": "line0", "start": 0.0, "end": 2.0, "word_start": 0, "word_end": 1,
         "match_score": 0.9, "boundary_gap": 1.0},
        {"text": "line1", "start": 3.0, "end": 5.0, "word_start": 2, "word_end": 3,
         "match_score": 0.9, "boundary_gap": None},
    ]
    words = []
    # Two silences equidistant from target (2.5): one at 2.3, one at 2.7
    silences = [
        {"start": 2.2, "end": 2.4},  # midpoint 2.3
        {"start": 2.6, "end": 2.8},  # midpoint 2.7
    ]
    duration = 5.0

    refined, weak = ab.refine_boundaries(alignment, words, silences, duration)

    # Boundary 0 should be marked weak (ambiguous)
    assert 0 in weak
    print("✓ refine_boundaries_ambiguous")


def test_refine_boundaries_monotonic():
    """Test that monotonic order is enforced."""
    alignment = [
        {"text": "line0", "start": 0.0, "end": 1.0, "word_start": 0, "word_end": 1,
         "match_score": 0.9, "boundary_gap": 1.0},
        {"text": "line1", "start": 2.0, "end": 3.0, "word_start": 2, "word_end": 3,
         "match_score": 0.9, "boundary_gap": 1.0},
        {"text": "line2", "start": 4.0, "end": 5.0, "word_start": 4, "word_end": 5,
         "match_score": 0.9, "boundary_gap": None},
    ]
    words = []
    # Two wide silences, but they overlap: 1.0-2.5 and 2.0-3.0
    silences = [
        {"start": 1.0, "end": 2.5},  # midpoint 1.75, target for boundary 0 is (1+2)/2=1.5
        {"start": 2.0, "end": 3.0},  # midpoint 2.5, target for boundary 1 is (3+4)/2=3.5
    ]
    duration = 5.0

    refined, weak = ab.refine_boundaries(alignment, words, silences, duration)

    # The first boundary might be refined, but if second conflicts it should be marked weak
    # This tests the monotonicity constraint
    if len(weak) == 0:
        # Both refined without conflict
        gap0_end = refined[0]["gap_end"]
        gap1_start = refined[1].get("gap_start")
        if "gap_start" in refined[1]:
            assert gap0_end <= gap1_start, "Gap overlap detected"
    print("✓ refine_boundaries_monotonic")


def test_compute_segment_bounds():
    """Test segment bounds computation using acoustic gap fields."""
    # Test case: 3 lines with refined gaps
    alignment = [
        {"text": "line0", "gap_start": 1.0, "gap_end": 1.5},
        {"text": "line1", "gap_start": 2.5, "gap_end": 3.0},
        {"text": "line2", "gap_start": None, "gap_end": None},  # Last line
    ]
    duration = 10.0

    # Line 0 (first): seg_start=0, seg_end=gap_start+0.12=1.12
    seg_start, seg_end = ab.compute_segment_bounds(0, 3, alignment, duration)
    assert seg_start == 0.0, f"Line 0 start should be 0.0, got {seg_start}"
    assert seg_end == 1.12, f"Line 0 end should be 1.12, got {seg_end}"

    # Line 1 (middle): seg_start=prev_gap_end-0.08=1.5-0.08=1.42, seg_end=gap_start+0.12=2.62
    seg_start, seg_end = ab.compute_segment_bounds(1, 3, alignment, duration)
    assert seg_start == 1.42, f"Line 1 start should be 1.42, got {seg_start}"
    assert seg_end == 2.62, f"Line 1 end should be 2.62, got {seg_end}"

    # Line 2 (last): seg_start=prev_gap_end-0.08=3.0-0.08=2.92, seg_end=duration=10.0
    seg_start, seg_end = ab.compute_segment_bounds(2, 3, alignment, duration)
    assert seg_start == 2.92, f"Line 2 start should be 2.92, got {seg_start}"
    assert seg_end == 10.0, f"Line 2 end should be 10.0, got {seg_end}"

    print("✓ compute_segment_bounds")


def test_compute_segment_bounds_zero_gap():
    """Test segment bounds with zero word gap (adjacent lines)."""
    # Alignment where line 0 ends immediately when line 1 starts
    alignment = [
        {"text": "line0", "gap_start": 1.0, "gap_end": 1.0},  # Zero gap
        {"text": "line1", "gap_start": 2.0, "gap_end": 2.0},  # Zero gap
    ]
    duration = 5.0

    # Line 0: seg_start=0, seg_end=1.0+0.12=1.12
    seg_start, seg_end = ab.compute_segment_bounds(0, 2, alignment, duration)
    assert seg_start == 0.0
    assert seg_end == 1.12

    # Line 1: seg_start=1.0-0.08=0.92, seg_end=5.0 (last line)
    seg_start, seg_end = ab.compute_segment_bounds(1, 2, alignment, duration)
    assert seg_start == 0.92
    assert seg_end == 5.0

    print("✓ compute_segment_bounds_zero_gap")


def test_compute_segment_bounds_missing_gap():
    """Test that missing gap fields raise ValueError when required."""
    # Non-last line missing gap_start should raise
    alignment1 = [
        {"text": "line0"},  # Missing gap_start (required for non-last)
        {"text": "line1", "gap_start": 2.0, "gap_end": 2.5},
    ]
    duration = 5.0

    try:
        ab.compute_segment_bounds(0, 2, alignment1, duration)
        assert False, "Should raise ValueError for missing gap_start in non-last line"
    except ValueError as e:
        assert "gap_start" in str(e)

    # Non-first line missing previous gap_end should raise
    alignment2 = [
        {"text": "line0"},  # Missing gap_end (required for previous line of non-first line)
        {"text": "line1"},  # Last line, doesn't need gap fields
    ]

    try:
        ab.compute_segment_bounds(1, 2, alignment2, duration)
        assert False, "Should raise ValueError for missing previous gap_end in non-first line"
    except ValueError as e:
        assert "gap_end" in str(e)

    print("✓ compute_segment_bounds_missing_gap")


def test_compute_segment_bounds_validates_range():
    """Test that bounds are validated within [0, duration]."""
    alignment = [
        {"text": "line0", "gap_start": 1.0, "gap_end": 1.0},
        {"text": "line1", "gap_start": 15.0, "gap_end": 15.0},  # Beyond duration
    ]
    duration = 10.0

    # Line 1: seg_start=1.0-0.08=0.92, seg_end=15.0+0.12=15.12
    # After clamping: seg_start=0.92, seg_end=10.0 (valid)
    seg_start, seg_end = ab.compute_segment_bounds(1, 2, alignment, duration)
    assert 0 <= seg_start < seg_end <= duration
    assert seg_end == 10.0, f"seg_end should be clamped to duration 10.0, got {seg_end}"

    print("✓ compute_segment_bounds_validates_range")


def test_compute_segment_bounds_final_line_no_gap():
    """Test that final line with no gap fields works (last line doesn't need them)."""
    # 3 lines: first two have gaps, last has none
    alignment = [
        {"text": "line0", "gap_start": 1.0, "gap_end": 1.5},
        {"text": "line1", "gap_start": 2.5, "gap_end": 3.0},
        {"text": "line2"},  # No gap_start, gap_end fields (it's the last line)
    ]
    duration = 10.0

    # Line 2 (last): seg_start=prev_gap_end-0.08=3.0-0.08=2.92, seg_end=duration=10.0
    seg_start, seg_end = ab.compute_segment_bounds(2, 3, alignment, duration)
    assert seg_start == 2.92, f"Line 2 start should be 2.92, got {seg_start}"
    assert seg_end == 10.0, f"Line 2 end should be 10.0 (duration), got {seg_end}"

    print("✓ compute_segment_bounds_final_line_no_gap")


def test_compute_segment_bounds_single_line_no_gaps():
    """Test that single-line batch with no gaps works."""
    # Single line: no gap_start, gap_end needed
    alignment = [
        {"text": "only line"},  # No gap fields
    ]
    duration = 5.0

    # Single line (first and last): seg_start=0, seg_end=duration=5.0
    seg_start, seg_end = ab.compute_segment_bounds(0, 1, alignment, duration)
    assert seg_start == 0.0, f"Single line start should be 0.0, got {seg_start}"
    assert seg_end == 5.0, f"Single line end should be 5.0 (duration), got {seg_end}"

    print("✓ compute_segment_bounds_single_line_no_gaps")


if __name__ == "__main__":
    test_normalize_alpha()
    test_levenshtein_align_exact()
    test_levenshtein_align_noisy()
    test_refine_boundaries_single_silence()
    test_refine_boundaries_too_narrow_gap()
    test_refine_boundaries_ambiguous()
    test_refine_boundaries_monotonic()
    test_compute_segment_bounds()
    test_compute_segment_bounds_zero_gap()
    test_compute_segment_bounds_missing_gap()
    test_compute_segment_bounds_validates_range()
    test_compute_segment_bounds_final_line_no_gap()
    test_compute_segment_bounds_single_line_no_gaps()
    print("\n✅ All alignment helper tests passed!")

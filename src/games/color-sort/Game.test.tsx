/**
 * ColorSort component regression — StrictMode-safe completion.
 *
 * React.StrictMode double-invokes setState updater functions in development to
 * surface impurity. The original `setSolved(s => { stage.good(); return s+1 })`
 * caused stage.good() to fire twice per puzzle completion, corrupting the done
 * counter and potentially calling onFinish early or multiple times.
 *
 * Fix: use `const ns = solved + 1; setSolved(ns)` (a plain value) so the side
 * effects in afterPour run once and are never inside an updater function.
 *
 * This test renders the game inside React.StrictMode, solves a puzzle, and
 * verifies stage.good() fires exactly once per completion event.
 */
import React from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeRng } from '../../kit/random'
import { canPour, isSolved, makePuzzle, pour, sizeFor } from './logic'
import ColorSort from './Game'

vi.mock('../../kit/sound', () => ({
  sound: { tap: vi.fn(), pop: vi.fn(), tone: vi.fn(), good: vi.fn() },
}))

/** Mock useStage so we can count exactly how many times stage.good() fires. */
let goodCallCount = 0
vi.mock('../../kit/SceneShell', () => ({
  useStage: (_total: number, _onFinish: () => void) => ({
    done: 0,
    total: _total,
    over: false,
    mood: 'idle',
    // Returns false (game continues), but increments counter.
    good: () => { goodCallCount++; return false },
    slip: () => {},
  }),
}))

afterEach(() => { cleanup(); goodCallCount = 0 })

/** Returns tube-index labels for aria queries: t('tube', {n:1}) → '1'. */
const t = (key: string, params?: Record<string, unknown>) =>
  key === 'tube' && params?.n != null ? String(params.n) : key

/** Full BFS solution: returns the sequence of [from, to] pour moves. */
function findSolution(start: number[][], cap: number): [number, number][] {
  if (isSolved(start, cap)) return []
  const key = (tubes: number[][]) => tubes.map(t => t.join(',')).sort().join('|')
  type Node = { tubes: number[][]; path: [number, number][] }
  const seen = new Set([key(start)])
  const q: Node[] = [{ tubes: start, path: [] }]
  while (q.length) {
    const { tubes, path } = q.shift()!
    for (let from = 0; from < tubes.length; from++) {
      for (let to = 0; to < tubes.length; to++) {
        if (!canPour(tubes, from, to, cap)) continue
        const { tubes: next } = pour(tubes, from, to, cap)
        const k = key(next)
        if (seen.has(k)) continue
        seen.add(k)
        const newPath: [number, number][] = [...path, [from, to]]
        if (isSolved(next, cap)) return newPath
        q.push({ tubes: next, path: newPath })
      }
    }
  }
  return []
}

describe('ColorSort — stage.good fires exactly once per puzzle completion', () => {
  beforeEach(() => {
    // prefers-reduced-motion: matches=true → pourMs()=0, pours commit synchronously.
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockReturnValue({ matches: true, addListener: vi.fn(), removeListener: vi.fn() }),
    })
  })

  it('stage.good called exactly once in StrictMode after solving a puzzle', async () => {
    vi.useFakeTimers()

    // Predict the first puzzle (same seed=1, level=1 as the game will use).
    const { colors, cap, empty } = sizeFor(1, 0)
    const predictRng = makeRng(1)
    const puzzle = makePuzzle(predictRng, colors, cap, empty)
    const solution = findSolution(puzzle.tubes, cap)
    expect(solution.length).toBeGreaterThan(0)

    const { getAllByRole } = render(
      <React.StrictMode>
        <ColorSort level={1} seed={1} t={t} onFinish={() => {}} />
      </React.StrictMode>
    )

    // Execute the solution: each move is two taps (pick source, then destination).
    for (const [from, to] of solution) {
      const tubeBtns = getAllByRole('button').filter(
        b => /^\d+$/.test(b.getAttribute('aria-label') ?? ''),
      )
      await act(async () => { fireEvent.pointerDown(tubeBtns[from]) })
      // Destination click: might go through a different tube button after tubes re-render.
      const tubeBtns2 = getAllByRole('button').filter(
        b => /^\d+$/.test(b.getAttribute('aria-label') ?? ''),
      )
      await act(async () => { fireEvent.pointerDown(tubeBtns2[to]) })
      await act(async () => { vi.runAllTimers() })
    }

    // Exactly 1 call to stage.good — if the impure-updater bug were present,
    // StrictMode's double-invocation would have made this 2.
    expect(goodCallCount).toBe(1)
    vi.useRealTimers()
  })
})

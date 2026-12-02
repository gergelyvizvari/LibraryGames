import { describe, expect, it } from 'vitest'
import { makeRng } from '../../kit/random'
import { countRange, makeDots, optionCount, options, pointsFor } from './logic'

describe('how many', () => {
  it('level 1 starts small and groups grow with level', () => {
    const [min1, max1] = countRange(1)
    expect(min1).toBe(1)
    expect(max1).toBe(4)
    for (let level = 2; level <= 10; level++) {
      const [min, max] = countRange(level)
      const [prevMin, prevMax] = countRange(level - 1)
      expect(min).toBeGreaterThanOrEqual(prevMin)
      expect(max).toBeGreaterThanOrEqual(prevMax)
    }
    // Higher levels allow large groups for estimation
    expect(countRange(10)[1]).toBeGreaterThan(10)
  })

  it('places exactly n dots at every level', () => {
    const rng = makeRng(6)
    for (let level = 1; level <= 10; level++) {
      const [, max] = countRange(level)
      expect(makeDots(rng, max)).toHaveLength(max)
    }
  })

  it('level 1 offers 3 choices, higher levels offer 4', () => {
    expect(optionCount(1)).toBe(3)
    expect(optionCount(2)).toBe(4)
    expect(optionCount(10)).toBe(4)
  })

  it('offers the right number of answers including the right one', () => {
    const rng = makeRng(1)
    for (let n = 1; n <= 25; n++) {
      const o3 = options(rng, n, 3)
      expect(o3).toHaveLength(3)
      expect(o3).toContain(n)

      const o4 = options(rng, n, 4)
      expect(o4).toHaveLength(4)
      expect(o4).toContain(n)
    }
  })

  it('3-choice options are compact neighbors centered on answer', () => {
    // Level 1 count mode: 3 choices should be [n-1, n, n+1] but clamped to 1+
    expect(options(makeRng(1), 1, 3)).toEqual([1, 2, 3])
    expect(options(makeRng(1), 2, 3)).toEqual([1, 2, 3])
    expect(options(makeRng(1), 3, 3)).toEqual([2, 3, 4])
    expect(options(makeRng(1), 4, 3)).toEqual([3, 4, 5])
    expect(options(makeRng(1), 10, 3)).toEqual([9, 10, 11])
  })

  it('gives some points for being close', () => {
    expect(pointsFor(7, 7)).toBe(20)
    expect(pointsFor(6, 7)).toBe(5)
    expect(pointsFor(3, 7)).toBe(0)
  })
})

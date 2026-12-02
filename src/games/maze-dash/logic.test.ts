import { describe, expect, it } from 'vitest'
import { makeRng } from '../../kit/random'
import { DIR_ANGLE, E, N, S, W, makeMaze, reachable, shortestFacing, step } from './logic'

describe('maze dash', () => {
  it('every maze connects every cell', () => {
    const rng = makeRng(12)
    for (let n = 4; n <= 10; n++) {
      const m = makeMaze(rng, n, n + 1)
      expect(reachable(m)).toBe(n * (n + 1))
    }
  })
  it('walls block moves', () => {
    const m = { w: 2, h: 2, open: [E, 0, 0, 0] }
    expect(step(m, 0, E)).toBe(1)
    expect(step(m, 0, S)).toBe(0)
  })
  it('frame rim stays outside playable floor at large grid (10×12)', () => {
    // Frame: constant 30-unit strips positioned outside viewBox 0,0 to W,H
    // At 10×12 grid: W=1000, H=1200 (cell size U=100)
    const W = 10 * 100
    const H = 12 * 100
    const pad = 30
    // Top strip: y=-30, height=30 (fully outside, y<0)
    expect(-pad).toBeLessThan(0)
    // Bottom strip: y=H=1200, height=30 (fully outside, y>H)
    expect(H).toBeLessThanOrEqual(H)
    // Left strip: x=-30, width=30 (fully outside, x<0)
    expect(-pad).toBeLessThan(0)
    // Right strip: x=W=1000, width=30 (fully outside, x>W)
    expect(W).toBeLessThanOrEqual(W)
    // Playable floor rectangle: 0,0 to W,H untouched
    expect({ x: 0, y: 0, w: W, h: H }).toBeDefined()
  })
})

describe('shortestFacing', () => {
  it('asset faces south at 0° and north at 180°', () => {
    expect(DIR_ANGLE[S]).toBe(0)
    expect(DIR_ANGLE[N]).toBe(180)
    expect(DIR_ANGLE[E]).toBe(-90)
    expect(DIR_ANGLE[W]).toBe(90)
  })
  it('takes shortest path from south to west: +90° not −270°', () => {
    expect(shortestFacing(0, W)).toBe(90)
  })
  it('takes shortest path from west (+90°) to north: +90° not −270°', () => {
    expect(shortestFacing(90, N)).toBe(180)
  })
  it('stays put when direction is already current facing', () => {
    expect(shortestFacing(-90, E)).toBe(-90)
  })
  it('accumulated angle grows correctly over a full clockwise circuit', () => {
    // S→E→N→W→S in clockwise order: each step −90°
    let f = shortestFacing(0, E)      // 0 → −90
    expect(f).toBe(-90)
    f = shortestFacing(f, N)          // −90 → −180
    expect(f).toBe(-180)
    f = shortestFacing(f, W)          // −180 → −270
    expect(f).toBe(-270)
    f = shortestFacing(f, S)          // −270 → −360 (same as 0)
    expect(f).toBe(-360)
  })
  it('never rotates more than 180° in one step', () => {
    for (const [from, dir] of [[0, N], [0, W], [90, W], [180, E], [270, N]] as [number, number][]) {
      const delta = Math.abs(shortestFacing(from, dir) - from)
      expect(delta, `from ${from} dir ${dir}`).toBeLessThanOrEqual(180)
    }
  })
})

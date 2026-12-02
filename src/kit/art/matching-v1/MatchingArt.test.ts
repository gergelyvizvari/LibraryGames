import { describe, expect, it } from 'vitest'
import { critterKinds } from '../../critters'
import { thingIds } from '../../things'
import { CRITTER_CELLS, THING_CELLS } from './MatchingArt'

describe('MatchingArt atlas cell maps', () => {
  it('every critter kind has a cell in the 4×2 animals atlas', () => {
    for (const kind of critterKinds) {
      const cell = CRITTER_CELLS[kind]
      expect(cell, `missing cell for ${kind}`).toBeDefined()
      const [col, row] = cell
      expect(col).toBeGreaterThanOrEqual(0)
      expect(col).toBeLessThan(4)
      expect(row).toBeGreaterThanOrEqual(0)
      expect(row).toBeLessThan(2)
    }
  })

  it('every critter kind has a unique cell position', () => {
    const keys = critterKinds.map((k) => CRITTER_CELLS[k].join(','))
    expect(new Set(keys).size).toBe(critterKinds.length)
  })

  it('every thing ID has a cell in the 4×4 objects atlas', () => {
    for (const id of thingIds) {
      const cell = THING_CELLS[id]
      expect(cell, `missing cell for ${id}`).toBeDefined()
      const [col, row] = cell
      expect(col).toBeGreaterThanOrEqual(0)
      expect(col).toBeLessThan(4)
      expect(row).toBeGreaterThanOrEqual(0)
      expect(row).toBeLessThan(4)
    }
  })

  it('every thing ID has a unique cell position', () => {
    const keys = thingIds.map((id) => THING_CELLS[id].join(','))
    expect(new Set(keys).size).toBe(thingIds.length)
  })

  it('objects atlas covers the brief-specified reading order', () => {
    // Row-by-row order from the brief; verify spot-checks.
    expect(THING_CELLS['apple']).toEqual([0, 0])
    expect(THING_CELLS['berries']).toEqual([3, 0])
    expect(THING_CELLS['flower']).toEqual([0, 1])
    expect(THING_CELLS['snowball']).toEqual([3, 3])
    expect(THING_CELLS['moon']).toEqual([0, 3])
  })
})

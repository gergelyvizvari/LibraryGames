import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { sanitizeSlots, moveSlot, loadSlots, saveSlots, PAGE_SIZE, type BookSlot } from './bookSlots'
import { defaultBookOrder } from './bookOrder'

describe('bookSlots', () => {
  const validIds = ['game1', 'game2', 'game3', 'game4', 'game5']

  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    localStorage.clear()
  })

  describe('sanitizeSlots', () => {
    it('preserves null holes in exact positions', () => {
      const input: BookSlot[] = ['game1', null, 'game2', null, 'game3']
      const result = sanitizeSlots(input, validIds)
      expect(result[0]).toBe('game1')
      expect(result[1]).toBeNull()
      expect(result[2]).toBe('game2')
      expect(result[3]).toBeNull()
      expect(result[4]).toBe('game3')
    })

    it('replaces unknown IDs with null', () => {
      const input: BookSlot[] = ['game1', 'unknown-game', 'game2']
      const result = sanitizeSlots(input, validIds)
      expect(result[0]).toBe('game1')
      expect(result[1]).toBeNull()
      expect(result[2]).toBe('game2')
    })

    it('replaces duplicates with null', () => {
      const input: BookSlot[] = ['game1', 'game1', 'game2']
      const result = sanitizeSlots(input, validIds)
      expect(result[0]).toBe('game1')
      expect(result[1]).toBeNull()
      expect(result[2]).toBe('game2')
    })

    it('appends missing valid IDs after last occupied slot', () => {
      const input: BookSlot[] = ['game1', null, 'game2']
      const result = sanitizeSlots(input, validIds)
      // Last occupied in input is at index 2
      // Missing games should be appended after the input (at index 3+)
      expect(result[3]).toBe('game3')
      expect(result[4]).toBe('game4')
      expect(result[5]).toBe('game5')
    })

    it('pads length to multiple of PAGE_SIZE with PAGE_SIZE minimum', () => {
      const input: BookSlot[] = ['game1', 'game2', 'game3']
      const result = sanitizeSlots(input, validIds)
      expect(result.length).toBe(PAGE_SIZE)
      expect(result.length % PAGE_SIZE).toBe(0)
    })

    it('extends to 2+ pages if many games', () => {
      const manyGames = Array.from({ length: 15 }, (_, i) => `g${i}`)
      const input = manyGames.slice(0, 10)
      const result = sanitizeSlots(input, manyGames)
      expect(result.length).toBeGreaterThanOrEqual(PAGE_SIZE * 2)
      expect(result.length % PAGE_SIZE).toBe(0)
    })

    it('bounds massive arrays to validIds.length * PAGE_SIZE max', () => {
      const hugeInput = Array.from({ length: 1000 }, (_, i) => `g${i}`)
      const result = sanitizeSlots(hugeInput, validIds)
      expect(result.length).toBeLessThanOrEqual(validIds.length * PAGE_SIZE)
    })

    it('handles null/undefined/corrupt input by using default', () => {
      const result1 = sanitizeSlots(null, validIds)
      const result2 = sanitizeSlots(undefined, validIds)
      const result3 = sanitizeSlots('not an array', validIds)
      sanitizeSlots(defaultBookOrder(validIds), validIds)
      expect(result1.length % PAGE_SIZE).toBe(0)
      expect(result2.length % PAGE_SIZE).toBe(0)
      expect(result3.length % PAGE_SIZE).toBe(0)
    })

    it('roundtrip preserves structure exactly', () => {
      const original: BookSlot[] = ['game1', null, 'game2', null, 'game3', ...Array(7).fill(null)]
      const result = sanitizeSlots(original, validIds)
      const roundtrip = sanitizeSlots(result, validIds)
      expect(roundtrip).toEqual(result)
    })
  })

  describe('moveSlot', () => {
    it('moves to empty position without tightening', () => {
      const slots: BookSlot[] = ['game1', null, 'game2', null, ...Array(8).fill(null)]
      const result = moveSlot(slots, 'game1', 1)
      expect(result[1]).toBe('game1')
      expect(result[0]).toBeNull()
      expect(result[2]).toBe('game2') // unchanged
    })

    it('moves to occupied position with insertion-shift backwards', () => {
      const slots: BookSlot[] = ['game1', 'game2', 'game3', ...Array(9).fill(null)]
      const result = moveSlot(slots, 'game3', 0)
      expect(result[0]).toBe('game3')
      expect(result[1]).toBe('game1')
      expect(result[2]).toBe('game2')
    })

    it('moves to occupied position with insertion-shift forwards', () => {
      const slots: BookSlot[] = ['game1', 'game2', 'game3', ...Array(9).fill(null)]
      const result = moveSlot(slots, 'game1', 2)
      expect(result[0]).toBe('game2')
      expect(result[1]).toBe('game3')
      expect(result[2]).toBe('game1')
    })

    it('preserves all games and length', () => {
      const slots: BookSlot[] = ['game1', null, 'game2', 'game3', ...Array(8).fill(null)]
      const before = slots.filter(s => s !== null)
      const result = moveSlot(slots, 'game1', 3)
      const after = result.filter(s => s !== null)
      expect(result.length).toBe(slots.length)
      expect(after.sort()).toEqual(before.sort())
    })

    it('returns unchanged if index out of bounds', () => {
      const slots: BookSlot[] = ['game1', 'game2', ...Array(10).fill(null)]
      expect(moveSlot(slots, 'game1', -1)).toEqual(slots)
      expect(moveSlot(slots, 'game1', slots.length)).toEqual(slots)
    })

    it('returns unchanged if game not found', () => {
      const slots: BookSlot[] = ['game1', 'game2', ...Array(10).fill(null)]
      expect(moveSlot(slots, 'unknown', 1)).toEqual(slots)
    })

    it('returns unchanged if moving to same position', () => {
      const slots: BookSlot[] = ['game1', 'game2', ...Array(10).fill(null)]
      expect(moveSlot(slots, 'game1', 0)).toEqual(slots)
    })

    it('pure function: does not mutate original', () => {
      const slots: BookSlot[] = ['game1', 'game2', ...Array(10).fill(null)]
      const original = [...slots]
      moveSlot(slots, 'game1', 2)
      expect(slots).toEqual(original)
    })
  })

  describe('loadSlots / saveSlots', () => {
    it('v2 format roundtrip preserves slots', () => {
      const slots: BookSlot[] = ['game1', null, 'game2', ...Array(9).fill(null)]
      saveSlots(slots)
      const loaded = loadSlots(validIds)
      expect(loaded[0]).toBe('game1')
      expect(loaded[1]).toBeNull()
      expect(loaded[2]).toBe('game2')
    })

    it('legacy v1 migration: flat order to slots', () => {
      // Simulate v1 format: flat order array
      const legacyOrder = ['game1', 'game2', 'game3']
      localStorage.setItem('lg.book.order.v1', JSON.stringify(legacyOrder))
      const loaded = loadSlots(validIds)
      expect(loaded[0]).toBe('game1')
      expect(loaded[1]).toBe('game2')
      expect(loaded[2]).toBe('game3')
    })

    it('legacy v1 migration with 51 games extends to 60 slots', () => {
      const seed20 = [
        'feed-monster', 'acorn-shop', 'puppy-spots', 'rainbow-mix', 'pegasus-post',
        'hedgehog-post', 'color-sort', 'forest-feast', 'clock-catch', 'how-many',
        'bridge-builder', 'shadow-match', 'pair-rush', 'animal-sounds', 'rhyme-time',
        'story-order', 'country-map', 'uk-map', 'continent-sort', 'firefly-night',
      ]
      const extra31 = Array.from({ length: 31 }, (_, i) => `extra${i}`)
      const allValid = [...seed20, ...extra31]
      const legacyOrder = seed20.concat(extra31.slice(0, 31))

      localStorage.setItem('lg.book.order.v1', JSON.stringify(legacyOrder))
      const loaded = loadSlots(allValid)
      expect(loaded.length).toBe(60) // 5 pages
    })

    it('missing data falls back to sanitized default order', () => {
      const loaded = loadSlots(validIds)
      expect(loaded.length).toBe(PAGE_SIZE)
      expect(loaded[0]).toBe('game1') // from defaultBookOrder
    })

    it('corrupt v2 data falls back to default', () => {
      localStorage.setItem('lg.book.layout.v2', JSON.stringify({ version: 2 })) // missing slots
      const loaded = loadSlots(validIds)
      expect(loaded.length).toBe(PAGE_SIZE)
    })

    it('blocked storage tolerates gracefully (load returns default)', () => {
      const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage blocked')
      })
      const loaded = loadSlots(validIds)
      expect(loaded.length).toBe(PAGE_SIZE)
      spy.mockRestore()
    })

    it('blocked storage tolerates gracefully (save silently fails)', () => {
      const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage blocked')
      })
      expect(() => saveSlots(['game1'])).not.toThrow()
      spy.mockRestore()
    })

    it('saveSlots does not overwrite v1 key on write', () => {
      const legacyOrder = ['legacy1', 'legacy2']
      localStorage.setItem('lg.book.order.v1', JSON.stringify(legacyOrder))
      const slots: BookSlot[] = ['game1', ...Array(11).fill(null)]
      saveSlots(slots)
      // v1 key should still exist
      expect(localStorage.getItem('lg.book.order.v1')).toBe(JSON.stringify(legacyOrder))
    })

    it('v2 format takes precedence over v1 when both exist', () => {
      const legacyOrder = ['legacy1', 'legacy2']
      const v2Slots: BookSlot[] = ['game1', null, 'game2', ...Array(9).fill(null)]
      localStorage.setItem('lg.book.order.v1', JSON.stringify(legacyOrder))
      saveSlots(v2Slots)
      const loaded = loadSlots(validIds)
      expect(loaded[0]).toBe('game1')
      expect(loaded[1]).toBeNull()
      expect(loaded[2]).toBe('game2')
    })
  })

  describe('integration', () => {
    it('complete workflow: save, load, move, save again', () => {
      const initial: BookSlot[] = ['game1', 'game2', 'game3', ...Array(9).fill(null)]
      saveSlots(initial)

      let loaded = loadSlots(validIds)
      expect(loaded[0]).toBe('game1')

      const moved = moveSlot(loaded, 'game1', 2)
      saveSlots(moved)

      loaded = loadSlots(validIds)
      expect(loaded[2]).toBe('game1')
    })

    it('handles no existing progress mutations', () => {
      const otherKey = 'some.other.progress'
      localStorage.setItem(otherKey, 'should-not-change')
      const slots: BookSlot[] = ['game1', ...Array(11).fill(null)]
      saveSlots(slots)
      expect(localStorage.getItem(otherKey)).toBe('should-not-change')
    })
  })
})

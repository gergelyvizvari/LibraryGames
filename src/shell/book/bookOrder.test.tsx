import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  seed20,
  defaultBookOrder,
  sanitizeOrder,
  moveGame,
  loadOrder,
  saveOrder,
  loadPage,
  savePage,
} from './bookOrder'

describe('bookOrder', () => {
  describe('seed20', () => {
    it('exports exactly 20 games', () => {
      expect(seed20).toHaveLength(20)
    })
    it('contains only strings', () => {
      expect(seed20.every(id => typeof id === 'string')).toBe(true)
    })
  })

  describe('defaultBookOrder', () => {
    it('seeds known games in order', () => {
      const all = [...seed20, 'unknown-game']
      const result = defaultBookOrder(all)
      expect(result.slice(0, 20)).toEqual(seed20)
    })
    it('appends new games', () => {
      const all = [...seed20, 'new-game-1', 'new-game-2']
      const result = defaultBookOrder(all)
      expect(result).toEqual([...seed20, 'new-game-1', 'new-game-2'])
    })
    it('handles empty valid list', () => {
      expect(defaultBookOrder([])).toEqual([])
    })
    it('filters out unknown seed games', () => {
      const all = [seed20[0], seed20[1], seed20[5]]
      const result = defaultBookOrder(all)
      expect(result).toEqual([seed20[0], seed20[1], seed20[5]])
    })
  })

  describe('sanitizeOrder', () => {
    it('removes unknown games', () => {
      const saved = [seed20[0], 'unknown', seed20[1]]
      const valid = [seed20[0], seed20[1], seed20[2]]
      const result = sanitizeOrder(saved, valid)
      expect(result).toEqual([seed20[0], seed20[1], seed20[2]])
    })
    it('removes duplicates', () => {
      const saved = [seed20[0], seed20[0], seed20[1]]
      const valid = [seed20[0], seed20[1]]
      const result = sanitizeOrder(saved, valid)
      expect(result).toEqual([seed20[0], seed20[1]])
    })
    it('appends new valid games', () => {
      const saved = [seed20[0], seed20[1]]
      const valid = [seed20[0], seed20[1], 'new-1', 'new-2']
      const result = sanitizeOrder(saved, valid)
      expect(result).toEqual([seed20[0], seed20[1], 'new-1', 'new-2'])
    })
    it('never drops valid games', () => {
      const saved = [seed20[0], 'unknown']
      const valid = seed20
      const result = sanitizeOrder(saved, valid)
      expect(result).toHaveLength(20)
      expect(result).toEqual(expect.arrayContaining(seed20))
    })
    it('maintains order of valid IDs from saved array', () => {
      const saved = [seed20[5], seed20[1], seed20[9]]
      const valid = [seed20[0], seed20[1], seed20[5], seed20[9]]
      const result = sanitizeOrder(saved, valid)
      expect(result.indexOf(seed20[5])).toBeLessThan(result.indexOf(seed20[1]))
      expect(result.indexOf(seed20[1])).toBeLessThan(result.indexOf(seed20[9]))
    })
  })

  describe('moveGame', () => {
    it('moves a game to target index', () => {
      const order = ['a', 'b', 'c', 'd', 'e']
      const result = moveGame(order, 'a', 3)
      expect(result).toEqual(['b', 'c', 'd', 'a', 'e'])
    })
    it('handles move to 0', () => {
      const order = ['a', 'b', 'c']
      const result = moveGame(order, 'c', 0)
      expect(result).toEqual(['c', 'a', 'b'])
    })
    it('handles move to end', () => {
      const order = ['a', 'b', 'c']
      const result = moveGame(order, 'a', 2)
      expect(result).toEqual(['b', 'c', 'a'])
    })
    it('returns original order if id not found', () => {
      const order = ['a', 'b', 'c']
      const result = moveGame(order, 'z', 1)
      expect(result).toBe(order)
    })
    it('returns original order if index out of bounds', () => {
      const order = ['a', 'b', 'c']
      const result = moveGame(order, 'a', 10)
      expect(result).toBe(order)
    })
    it('returns original order if negative index', () => {
      const order = ['a', 'b', 'c']
      const result = moveGame(order, 'a', -1)
      expect(result).toBe(order)
    })
    it('returns original order if moving to same index', () => {
      const order = ['a', 'b', 'c']
      const result = moveGame(order, 'b', 1)
      expect(result).toBe(order)
    })
    it('is a pure function (does not mutate)', () => {
      const order = ['a', 'b', 'c']
      const originalFirst = order[0]
      moveGame(order, 'a', 2)
      expect(order[0]).toBe(originalFirst)
    })
  })

  describe('localStorage integration', () => {
    beforeEach(() => {
      localStorage.clear()
    })

    afterEach(() => {
      localStorage.clear()
    })

    it('saveOrder and loadOrder round-trip', () => {
      const order = [seed20[0], seed20[5], 'custom-game']
      saveOrder(order)
      const loaded = loadOrder()
      expect(loaded).toEqual(order)
    })

    it('loadOrder returns undefined if no saved order', () => {
      expect(loadOrder()).toBeUndefined()
    })

    it('loadOrder handles corrupted JSON gracefully', () => {
      localStorage.setItem('lg.book.order.v1', 'not-json')
      expect(loadOrder()).toBeUndefined()
    })

    it('loadOrder handles non-array JSON gracefully', () => {
      localStorage.setItem('lg.book.order.v1', '{"order": []}')
      expect(loadOrder()).toBeUndefined()
    })

    it('loadOrder handles array with non-strings gracefully', () => {
      localStorage.setItem('lg.book.order.v1', '["a", 1, "b"]')
      expect(loadOrder()).toBeUndefined()
    })

    it('savePage and loadPage round-trip', () => {
      savePage(3)
      expect(loadPage()).toBe(3)
    })

    it('loadPage returns 0 if no saved page', () => {
      expect(loadPage()).toBe(0)
    })

    it('loadPage handles corrupted data gracefully', () => {
      localStorage.setItem('lg.book.page.v1', 'not-a-number')
      expect(loadPage()).toBe(0)
    })

    it('loadPage handles negative numbers as 0', () => {
      localStorage.setItem('lg.book.page.v1', '-5')
      expect(loadPage()).toBe(0)
    })

    it('saveOrder silently fails if storage unavailable', () => {
      const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage full')
      })
      try {
        // Should not throw
        expect(() => saveOrder(['a', 'b'])).not.toThrow()
      } finally {
        spy.mockRestore()
      }
    })

    it('loadOrder returns undefined if storage unavailable', () => {
      const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage blocked')
      })
      try {
        expect(loadOrder()).toBeUndefined()
      } finally {
        spy.mockRestore()
      }
    })

    it('loadPage returns 0 if storage unavailable', () => {
      const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage blocked')
      })
      try {
        expect(loadPage()).toBe(0)
      } finally {
        spy.mockRestore()
      }
    })

    it('uses versioned keys to isolate from other data', () => {
      saveOrder(['a', 'b'])
      savePage(5)
      expect(localStorage.getItem('lg.book.order.v1')).toBeTruthy()
      expect(localStorage.getItem('lg.book.page.v1')).toBeTruthy()
      expect(localStorage.getItem('lg.book.order')).toBeFalsy()
      expect(localStorage.getItem('lg.book.page')).toBeFalsy()
    })
  })
})

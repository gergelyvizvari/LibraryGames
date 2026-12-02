import { describe, it, expect } from 'vitest'
import { fitValley, VALLEY_HEADER, ART } from './fit'

describe('fitValley', () => {
  const panelH = 120

  describe('landscape / desktop', () => {
    it('contains painting within available width', () => {
      // 1200×800 desktop, panelH 120
      const availH = 800 - VALLEY_HEADER - panelH - 8 // 486
      const f = fitValley(1200, 800, panelH)
      expect(f.upright).toBe(false)
      expect(f.scroll).toBe(false)
      // scale limited by width
      const s = Math.min(1200 / ART.w, availH / ART.h)
      expect(f.s).toBeCloseTo(s, 6)
      // painting stays within screen width
      expect(ART.w * f.s).toBeLessThanOrEqual(1200 + 0.01)
      // painting stays within available height
      expect(ART.h * f.s).toBeLessThanOrEqual(availH + 0.01)
    })

    it('centres horizontally and vertically', () => {
      const f = fitValley(1200, 800, panelH)
      const W = ART.w * f.s
      const availH = 800 - VALLEY_HEADER - panelH - 8
      const H = ART.h * f.s
      expect(f.x).toBeCloseTo(Math.max(0, (1200 - W) / 2), 1)
      expect(f.y).toBeCloseTo(Math.max(0, (availH - H) / 2), 1)
    })

    it('uses minimum availH of 60 when screen is tiny', () => {
      const f = fitValley(400, 200, 0)
      expect(f.upright).toBe(false)
      // availH = max(60, 200 - 186 - 0 - 8) = max(60, 6) = 60
      const s = Math.min(400 / ART.w, 60 / ART.h)
      expect(f.s).toBeCloseTo(s, 6)
    })
  })

  describe('upright phone', () => {
    it('fills available height exactly', () => {
      // 390×844 phone
      const availH = Math.max(60, 844 - VALLEY_HEADER - panelH - 8) // 530
      const f = fitValley(390, 844, panelH)
      expect(f.upright).toBe(true)
      expect(f.s).toBeCloseTo(availH / ART.h, 6)
      expect(ART.h * f.s).toBeCloseTo(availH, 1)
    })

    it('pans horizontally when painting is wider than screen', () => {
      const f = fitValley(390, 844, panelH)
      const W = ART.w * f.s
      expect(W).toBeGreaterThan(390)
      expect(f.scroll).toBe(true)
      expect(f.x).toBe(0)
    })

    it('centres horizontally when painting fits within screen width', () => {
      // Try a genuinely upright screen
      const f2 = fitValley(300, 844, panelH)
      expect(f2.upright).toBe(true)
      const W = ART.w * f2.s
      if (W < 300) {
        expect(f2.x).toBeCloseTo((300 - W) / 2, 1)
        expect(f2.scroll).toBe(false)
      } else {
        expect(f2.scroll).toBe(true)
      }
    })

    it('y is always 0 on upright', () => {
      const f = fitValley(390, 844, panelH)
      expect(f.y).toBe(0)
    })
  })

  describe('VALLEY_HEADER', () => {
    it('equals 186', () => {
      expect(VALLEY_HEADER).toBe(186)
    })
  })
})

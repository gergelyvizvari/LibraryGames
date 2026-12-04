/**
 * launcherArt: unified animal+prop family-v2 icon coverage for all 51 registry games.
 * Tests:
 * - Every registry game resolves to family-v2 asset URL (not fallback meta.thumb)
 * - Fallback works for unknown game IDs
 * - No duplicate or missing mappings
 */

import { describe, expect, it } from 'vitest'
import { games } from '../../games/registry'
import { getLauncherArt } from './launcherArt'

describe('launcherArt: family-v2 unified icons', () => {
  it('all 51 registry games have family-v2 launcher art', () => {
    const noArt = games.filter(g => {
      const art = getLauncherArt(g.meta.id, undefined)
      return !art
    })
    expect(noArt).toHaveLength(0)
  })

  it('every game resolves family-v2 asset, not fallback meta.thumb', () => {
    games.forEach(g => {
      const familyArt = getLauncherArt(g.meta.id, undefined)
      const withFallback = getLauncherArt(g.meta.id, g.meta.thumb)
      // family-v2 should exist and differ from meta.thumb (which is a data URL or old icon)
      expect(familyArt).toBeTruthy()
      expect(familyArt).toMatch(/family-v2.*\.webp/)
      // ensure we're not silently falling back to thumb
      expect(familyArt).toBe(withFallback)
    })
  })

  it('fallback works for unknown game ID', () => {
    const unknownId = 'nonexistent-game-xyz'
    const fallbackUrl = 'data:image/svg+xml,...'
    const result = getLauncherArt(unknownId, fallbackUrl)
    expect(result).toBe(fallbackUrl)
  })

  it('fallback is undefined when not provided for unknown ID', () => {
    const unknownId = 'nonexistent-game-xyz'
    const result = getLauncherArt(unknownId, undefined)
    expect(result).toBeUndefined()
  })

  it('no duplicate game IDs in registry', () => {
    const ids = games.map(g => g.meta.id)
    const uniqueIds = new Set(ids)
    expect(uniqueIds.size).toBe(ids.length)
    expect(ids).toHaveLength(51)
  })

  it('launcher art map covers exactly the 51 registry games', () => {
    games.forEach(g => {
      const art = getLauncherArt(g.meta.id, undefined)
      expect(art).toBeTruthy()
      expect(art).toMatch(/\.webp$/)
    })
  })
})

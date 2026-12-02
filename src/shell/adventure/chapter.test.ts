import { afterEach, describe, expect, it } from 'vitest'
import { games } from '../../games/registry'
import {
  ACTIVITIES,
  ACTIVITY_ANCHORS,
  CHAPTER_KEY,
  LOCATIONS,
  _resetForTest,
  activitiesAt,
  clearJustLit,
  completeActivity,
  finished,
  foxRoute,
  fresh,
  isCompleted,
  loadChapter,
  loadNav,
  locationComplete,
  locationProgress,
  nextAtLocation,
  nextSuggested,
  parseChapter,
  peekJustLit,
  recordMission,
  saveChapter,
  saveNav,
  sceneRoute,
  suggestedLocation,
  _sceneGraphs,
  _activityNode,
  _defaultNode,
  SCENE_FOX_DEFAULT,
  ACTIVITY_FOX_FEET,
} from './chapter'
import { ART, FOCUS, fitForest, fitVisit } from './fit'

afterEach(() => {
  localStorage.clear()
  _resetForTest()
})

describe('the Lantern Festival adventure (twenty activities)', () => {
  it('has twenty activities across five locations, each an existing registered game', () => {
    expect(ACTIVITIES).toHaveLength(20)
    const ids = ACTIVITIES.map((a) => a.game)
    // No duplicates.
    expect(new Set(ids).size).toBe(20)
    // Every activity refers to a registered game.
    for (const a of ACTIVITIES) {
      expect(games.find((g) => g.meta.id === a.game), `missing game: ${a.game}`).toBeDefined()
    }
  })

  it('assigns exactly four activities to each of five locations', () => {
    expect(LOCATIONS).toHaveLength(5)
    for (const loc of LOCATIONS) {
      const acts = activitiesAt(loc.id)
      expect(acts, loc.id).toHaveLength(4)
      for (const a of acts) expect(a.location).toBe(loc.id)
    }
  })

  it('follows the approved twenty-game catalogue order', () => {
    expect(ACTIVITIES.map((a) => a.game)).toEqual([
      'hedgehog-post', 'story-order', 'opposites', 'word-families',
      'acorn-shop', 'color-sort', 'how-many', 'even-odd',
      'rainbow-mix', 'busy-bees', 'balloon-pop', 'rhythm-copy',
      'bridge-builder', 'lily-pads', 'shadow-match', 'maze-dash',
      'forest-feast', 'animal-sounds', 'clock-catch', 'firefly-night',
    ])
  })

  it('has activity anchors for all twenty activities', () => {
    for (const a of ACTIVITIES) {
      const anchor = ACTIVITY_ANCHORS[a.game]
      expect(anchor, `missing anchor: ${a.game}`).toBeDefined()
      expect(anchor.x).toBeGreaterThan(0)
      expect(anchor.y).toBeGreaterThan(0)
      expect(anchor.x).toBeLessThanOrEqual(100)
      expect(anchor.y).toBeLessThanOrEqual(100)
    }
  })

  it('has fox positions with perspective height for all locations', () => {
    for (const loc of LOCATIONS) {
      expect(loc.fox.h).toBeGreaterThan(0)
      expect(loc.fox.h).toBeLessThanOrEqual(30)
    }
  })

  it('starts fresh with nothing completed', () => {
    const c = fresh()
    expect(c.completed).toEqual([])
    expect(c.finaleSeen).toBe(false)
    expect(finished(c)).toBe(false)
    expect(nextSuggested(c)?.game).toBe('hedgehog-post')
    expect(suggestedLocation(c)).toBe('village')
  })

  it('plays from the first to the last activity, one at a time', () => {
    let c = fresh()
    for (const a of ACTIVITIES) {
      expect(finished(c)).toBe(false)
      c = completeActivity(c, a.game)
      expect(isCompleted(c, a.game)).toBe(true)
    }
    expect(finished(c)).toBe(true)
    expect(c.completed).toHaveLength(20)
    expect(nextSuggested(c)).toBeUndefined()
  })

  it('never duplicates a completed activity', () => {
    let c = completeActivity(fresh(), 'hedgehog-post')
    expect(c.completed).toHaveLength(1)
    c = completeActivity(c, 'hedgehog-post')
    expect(c.completed).toHaveLength(1)
    const again = completeActivity(c, 'hedgehog-post')
    expect(again).toBe(c)
  })

  it('allows any activity to be completed in any order (free choice)', () => {
    let c = fresh()
    c = completeActivity(c, 'firefly-night')
    expect(isCompleted(c, 'firefly-night')).toBe(true)
    expect(nextSuggested(c)?.game).toBe('hedgehog-post')
    c = completeActivity(c, 'acorn-shop')
    expect(isCompleted(c, 'acorn-shop')).toBe(true)
    expect(c.completed).toHaveLength(2)
  })

  it('ignores games that are not part of the adventure', () => {
    const c = completeActivity(fresh(), 'puppy-spots')
    expect(c.completed).toHaveLength(0)
    const c2 = completeActivity(fresh(), 'nonexistent-game')
    expect(c2.completed).toHaveLength(0)
  })

  it('tracks location progress: 0 to 4', () => {
    let c = fresh()
    expect(locationProgress(c, 'village')).toBe(0)
    expect(locationComplete(c, 'village')).toBe(false)
    c = completeActivity(c, 'hedgehog-post')
    expect(locationProgress(c, 'village')).toBe(1)
    c = completeActivity(c, 'story-order')
    c = completeActivity(c, 'opposites')
    c = completeActivity(c, 'word-families')
    expect(locationProgress(c, 'village')).toBe(4)
    expect(locationComplete(c, 'village')).toBe(true)
    expect(locationProgress(c, 'market')).toBe(0)
  })

  it('suggests the next activity within a location', () => {
    let c = fresh()
    expect(nextAtLocation(c, 'village')?.game).toBe('hedgehog-post')
    c = completeActivity(c, 'hedgehog-post')
    expect(nextAtLocation(c, 'village')?.game).toBe('story-order')
    c = completeActivity(c, 'story-order')
    c = completeActivity(c, 'opposites')
    c = completeActivity(c, 'word-families')
    expect(nextAtLocation(c, 'village')).toBeUndefined()
  })
})

describe('fox travel waypoints', () => {
  it('returns empty for same location', () => {
    expect(foxRoute('village', 'village')).toEqual([])
  })

  it('routes from village to river through the bridge', () => {
    const route = foxRoute('village', 'river')
    expect(route.length).toBeGreaterThanOrEqual(3)
    // All waypoints should have valid coordinates
    for (const wp of route) {
      expect(wp.x).toBeGreaterThan(0)
      expect(wp.y).toBeGreaterThan(0)
    }
  })

  it('routes market to meadow through shared junction without detouring through river', () => {
    const route = foxRoute('market', 'meadow')
    // Should NOT contain the river hub position (58.7, 47.9)
    const hasRiverHub = route.some((wp) => wp.x === 58.7 && wp.y === 47.9)
    expect(hasRiverHub).toBe(false)
    expect(route.length).toBe(3) // market tail, junction, meadow tail
  })

  it('routes village to market through the river hub', () => {
    const route = foxRoute('village', 'market')
    // Should contain the river hub position since these branches don't share a prefix
    const hasRiverHub = route.some((wp) => wp.x === 58.7 && wp.y === 47.9)
    expect(hasRiverHub).toBe(true)
    expect(route.length).toBe(10)
  })

  it('routes from river hub to hill with one waypoint', () => {
    const route = foxRoute('river', 'hill')
    expect(route.length).toBe(1)
  })

  it('produces the reverse route in reverse order', () => {
    const ab = foxRoute('village', 'market')
    const ba = foxRoute('market', 'village')
    expect(ba).toEqual([...ab].reverse())
  })
})

describe('persistence and migration', () => {
  it('survives a reload under the versioned key (v2)', () => {
    recordMission('hedgehog-post')
    recordMission('acorn-shop')
    const raw = JSON.parse(localStorage.getItem(CHAPTER_KEY)!)
    expect(raw.v).toBe(2)
    expect(raw.completed).toEqual(['hedgehog-post', 'acorn-shop'])
    expect(raw.finaleSeen).toBe(false)
    expect(loadChapter().completed).toEqual(['hedgehog-post', 'acorn-shop'])
  })

  it('migrates a v1 save (six sequential missions) to v2 set-based', () => {
    const c = parseChapter(JSON.stringify({ v: 1, done: 3, finaleSeen: false }))
    expect(c.completed).toEqual(['hedgehog-post', 'acorn-shop', 'rainbow-mix'])
    expect(c.finaleSeen).toBe(false)
    const full = parseChapter(JSON.stringify({ v: 1, done: 6, finaleSeen: true }))
    expect(full.completed).toEqual(['hedgehog-post', 'acorn-shop', 'rainbow-mix', 'bridge-builder', 'forest-feast', 'firefly-night'])
    expect(full.finaleSeen).toBe(false)
  })

  it('migrates v1 edge cases', () => {
    expect(parseChapter(JSON.stringify({ v: 1, done: 0 }))).toEqual(fresh())
    expect(parseChapter(JSON.stringify({ v: 1, done: 99 })).completed).toHaveLength(6)
    expect(parseChapter(JSON.stringify({ v: 1, done: -1 }))).toEqual(fresh())
  })

  it.each([
    ['nothing stored', null],
    ['broken JSON', '{nope'],
    ['unknown version', JSON.stringify({ v: 99, done: 3 })],
    ['not an object', '42'],
    ['null', 'null'],
  ])('starts fresh from %s', (_, raw) => {
    expect(parseChapter(raw)).toEqual(fresh())
  })

  it('filters out invalid game IDs from stored data', () => {
    const c = parseChapter(JSON.stringify({ v: 2, completed: ['hedgehog-post', 'fake-game', 'acorn-shop', 123], finaleSeen: false }))
    expect(c.completed).toEqual(['hedgehog-post', 'acorn-shop'])
  })

  it('deduplicates stored completed array', () => {
    const c = parseChapter(JSON.stringify({ v: 2, completed: ['hedgehog-post', 'hedgehog-post', 'acorn-shop'], finaleSeen: false }))
    expect(c.completed).toEqual(['hedgehog-post', 'acorn-shop'])
  })

  it('finaleSeen only when all twenty are done', () => {
    const c = parseChapter(JSON.stringify({ v: 2, completed: ACTIVITIES.slice(0, 10).map((a) => a.game), finaleSeen: true }))
    expect(c.finaleSeen).toBe(false)
    const full = parseChapter(JSON.stringify({ v: 2, completed: ACTIVITIES.map((a) => a.game), finaleSeen: true }))
    expect(full.finaleSeen).toBe(true)
  })

  it('leaving a game early changes nothing', () => {
    saveChapter({ completed: ['hedgehog-post'], finaleSeen: false })
    expect(loadChapter().completed).toEqual(['hedgehog-post'])
    expect(peekJustLit()).toBeNull()
  })

  it('remembers which activity to light when the child comes back', () => {
    recordMission('hedgehog-post')
    expect(peekJustLit()).toBe('hedgehog-post')
    clearJustLit()
    recordMission('hedgehog-post')
    expect(peekJustLit()).toBeNull()
  })

  it('keeps working when storage is blocked (in-memory fallback)', () => {
    const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    expect(loadChapter(blocked)).toEqual(fresh())
    expect(() => saveChapter({ completed: ['hedgehog-post'], finaleSeen: false }, blocked)).not.toThrow()
  })

  it('retains progress in memory when storage is blocked', () => {
    // Save via normal storage first
    saveChapter({ completed: ['hedgehog-post', 'acorn-shop'], finaleSeen: false })
    // Loading with blocked storage still returns fresh (no localStorage read)
    const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    // But saveChapter writes to memChapter, so a subsequent loadChapter with blocked storage uses the fallback
    saveChapter({ completed: ['bridge-builder'], finaleSeen: false }, blocked)
    const result = loadChapter(blocked)
    expect(result.completed).toEqual(['bridge-builder'])
  })
})

describe('navigation state persistence', () => {
  it('saves and restores navigation mode, location and activity', () => {
    saveNav({ mode: 'explore', location: 'meadow', activity: 'rainbow-mix' })
    const nav = loadNav()
    expect(nav.mode).toBe('explore')
    expect(nav.location).toBe('meadow')
    expect(nav.activity).toBe('rainbow-mix')
  })

  it('defaults to quest mode with no location', () => {
    const nav = loadNav()
    // If nothing stored, defaults to quest
    expect(nav.mode).toBe('quest')
  })

  it('validates stored navigation values', () => {
    localStorage.setItem('lg.adventure.lantern.nav', JSON.stringify({
      mode: 'bogus',
      location: 'fake-place',
      activity: 'nonexistent-game',
    }))
    const nav = loadNav()
    expect(nav.mode).toBe('quest') // invalid mode defaults to quest
    expect(nav.location).toBeNull() // invalid location filtered
    expect(nav.activity).toBeNull() // invalid activity filtered
  })

  it('survives broken nav JSON', () => {
    localStorage.setItem('lg.adventure.lantern.nav', '{nope')
    const nav = loadNav()
    expect(nav.mode).toBe('quest')
  })

  it('uses in-memory fallback when storage throws', () => {
    saveNav({ mode: 'explore', location: 'river', activity: 'lily-pads' })
    // Clear localStorage but memNav should still be set
    localStorage.clear()
    // loadNav reads from localStorage first (finds nothing), falls back to memNav
    const nav = loadNav()
    expect(nav.mode).toBe('explore')
    expect(nav.location).toBe('river')
  })
})

describe('fitting the forest to the screen', () => {
  const inFocus = (w: number, h: number) => {
    const f = fitForest(w, h)
    const W = ART.w * f.s
    const H = ART.h * f.s
    return { f, left: f.x + FOCUS.x0 * W, right: f.x + FOCUS.x1 * W, top: f.y + FOCUS.y0 * H, bottom: f.y + FOCUS.y1 * H, W, H }
  }

  it.each([
    [1024, 768],
    [1180, 820],
    [1366, 1024],
    [1280, 720],
    [1920, 1080],
    [844, 390],
    [667, 375],
  ])('a lying %i×%i screen shows every landmark', (w, h) => {
    const r = inFocus(w, h)
    expect(r.f.upright).toBe(false)
    expect(r.f.scroll).toBe(false)
    expect(r.left).toBeGreaterThanOrEqual(-0.5)
    expect(r.right).toBeLessThanOrEqual(w + 0.5)
    expect(r.top).toBeGreaterThanOrEqual(-0.5)
    expect(r.bottom).toBeLessThanOrEqual(h + 0.5)
  })

  it('an iPad on its side is filled edge to edge by the 4:3 painting', () => {
    const r = inFocus(1024, 768)
    expect(r.f.x).toBeCloseTo(0)
    expect(r.f.y).toBeCloseTo(0)
    expect(r.W).toBeCloseTo(1024)
  })

  it.each([
    [390, 844],
    [768, 1024],
    [820, 1180],
  ])('an upright %i×%i screen shows the whole height and slides sideways', (w, h) => {
    const r = inFocus(w, h)
    expect(r.f.upright).toBe(true)
    expect(r.f.y).toBeGreaterThanOrEqual(64)
    expect(r.f.y + r.H).toBeLessThanOrEqual(h - 200)
    expect(r.f.scroll || r.right - r.left <= w).toBe(true)
  })
})

describe('location visit painting stage (fitVisit)', () => {
  it.each([
    [390, 844],
    [768, 1024],
    [1024, 768],
  ])('at %i×%i the painting fits inside the screen and all props are reachable', (w, h) => {
    const v = fitVisit(w, h)
    expect(v.w).toBeGreaterThan(0)
    expect(v.h).toBeGreaterThan(0)
    expect(v.x).toBeGreaterThanOrEqual(0)
    expect(v.y).toBeGreaterThanOrEqual(60)
    // Painting doesn't extend beyond the screen
    expect(v.x + v.w).toBeLessThanOrEqual(w + 0.5)
    expect(v.y + v.h).toBeLessThanOrEqual(h + 0.5)
  })

  it('maintains the 4:3 aspect ratio', () => {
    const v = fitVisit(390, 844)
    expect(v.w / v.h).toBeCloseTo(ART.w / ART.h, 2)
  })

  it('phone portrait is width-limited (painting fills the width)', () => {
    const v = fitVisit(390, 844)
    expect(v.w).toBeCloseTo(390)
    expect(v.h).toBeLessThan(844 - 70)
  })

  it('landscape iPad is height-limited (painting fills the height)', () => {
    const v = fitVisit(1024, 768)
    expect(v.h).toBeCloseTo(768 - 70)
    expect(v.w).toBeLessThan(1024)
  })
})

describe('integration: routing and completion', () => {
  it('early exit (no recordMission call) awards nothing', () => {
    saveChapter(fresh())
    const before = loadChapter()
    expect(before.completed).toEqual([])
    // User starts a game and goes back without finishing: no recordMission
    const after = loadChapter()
    expect(after.completed).toEqual([])
    expect(peekJustLit()).toBeNull()
  })

  it('duplicate recordMission awards once and justLit only on first', () => {
    recordMission('hedgehog-post')
    expect(peekJustLit()).toBe('hedgehog-post')
    expect(loadChapter().completed).toEqual(['hedgehog-post'])
    clearJustLit()
    // Playing the same game again
    recordMission('hedgehog-post')
    expect(peekJustLit()).toBeNull()
    expect(loadChapter().completed).toEqual(['hedgehog-post'])
  })

  it('nav state (mode/location/activity) survives reload via storage', () => {
    saveNav({ mode: 'explore', location: 'market', activity: 'acorn-shop' })
    _resetForTest()
    const nav = loadNav()
    expect(nav.mode).toBe('explore')
    expect(nav.location).toBe('market')
    expect(nav.activity).toBe('acorn-shop')
  })

  it('completing all 20 activities marks the chapter finished, finale triggers once', () => {
    let ch = fresh()
    for (const a of ACTIVITIES) ch = completeActivity(ch, a.game)
    expect(finished(ch)).toBe(true)
    expect(ch.finaleSeen).toBe(false)
    // Mark finale seen and persist
    const seen = { ...ch, finaleSeen: true }
    saveChapter(seen)
    const reloaded = loadChapter()
    expect(reloaded.finaleSeen).toBe(true)
    // Finale should not replay
    expect(finished(reloaded) && !reloaded.finaleSeen).toBe(false)
  })

  it('legacy free play game does not mutate adventure progress', () => {
    recordMission('hedgehog-post')
    const before = loadChapter()
    const after = completeActivity(before, 'puppy-spots')
    expect(after).toBe(before)
    expect(after.completed).toEqual(['hedgehog-post'])
  })

  it('reward dismissal and return: justLit cleared by clearJustLit', () => {
    recordMission('color-sort')
    expect(peekJustLit()).toBe('color-sort')
    clearJustLit()
    expect(peekJustLit()).toBeNull()
    // Loading chapter still shows completion
    expect(isCompleted(loadChapter(), 'color-sort')).toBe(true)
  })

  it('quest acknowledgement: nextAtLocation advances past completed activity', () => {
    // Complete the first activity at market
    const marketActivities = activitiesAt('market')
    expect(marketActivities.length).toBe(4)
    const ch = completeActivity(fresh(), marketActivities[0].game)
    // Next at location should be the second activity, not the just-completed first
    const next = nextAtLocation(ch, 'market')
    expect(next).toBeDefined()
    expect(next!.game).toBe(marketActivities[1].game)
    expect(next!.game).not.toBe(marketActivities[0].game)
  })

  it('quest acknowledgement: nextAtLocation returns undefined when location is complete', () => {
    let ch = fresh()
    for (const a of activitiesAt('market')) ch = completeActivity(ch, a.game)
    expect(nextAtLocation(ch, 'market')).toBeUndefined()
    expect(locationComplete(ch, 'market')).toBe(true)
  })

  it('reward dismissal persists: justLit stays null through location→world→location', () => {
    recordMission('color-sort')
    clearJustLit()
    // Simulate going back to world and returning to the location
    saveNav({ mode: 'quest', location: null, activity: null })
    saveNav({ mode: 'quest', location: 'market', activity: 'color-sort' })
    // justLit should not come back
    expect(peekJustLit()).toBeNull()
    // But the activity is still completed
    expect(isCompleted(loadChapter(), 'color-sort')).toBe(true)
  })
})

describe('storage failure scenarios', () => {
  it('preserves progress when localStorage getter is inaccessible (safeStorage returns undefined)', () => {
    recordMission('hedgehog-post')
    recordMission('acorn-shop')
    expect(loadChapter().completed).toEqual(['hedgehog-post', 'acorn-shop'])
    // Simulate getter becoming inaccessible
    const ch = loadChapter(undefined)
    expect(ch.completed).toEqual(['hedgehog-post', 'acorn-shop'])
  })

  it('preserves progress when setItem fails and later reads return null', () => {
    recordMission('hedgehog-post')
    // Simulate: setItem throws, reads return null (data not persisted)
    const failWrite = {
      getItem: () => null,
      setItem: () => { throw new Error('QuotaExceeded') },
    }
    // Save more progress via failing storage (memChapter still updated)
    saveChapter({ completed: ['hedgehog-post', 'bridge-builder'], finaleSeen: false }, failWrite)
    // Load from failing storage (reads null) — memChapter must be preserved
    const ch = loadChapter(failWrite)
    expect(ch.completed).toEqual(['hedgehog-post', 'bridge-builder'])
  })

  it('preserves progress across game-to-map remount when localStorage data is lost', () => {
    // Child completes a game, recordMission saves
    recordMission('hedgehog-post')
    expect(loadChapter().completed).toEqual(['hedgehog-post'])
    // Simulate: localStorage data lost (cleared by browser or quota)
    localStorage.clear()
    // On remount, loadChapter is called — must not reset memChapter
    const ch = loadChapter()
    expect(ch.completed).toEqual(['hedgehog-post'])
  })

  it('preserves progress when setItem fails then loadChapter reads from real storage', () => {
    // Complete a game via real storage
    recordMission('hedgehog-post')
    // Simulate: save more progress but setItem fails
    const failSet = {
      getItem: (key: string) => localStorage.getItem(key),
      setItem: () => { throw new Error('QuotaExceeded') },
    }
    saveChapter({ completed: ['hedgehog-post', 'acorn-shop'], finaleSeen: false }, failSet)
    // Real storage only has hedgehog-post, but memChapter has 2
    const ch = loadChapter()
    expect(ch.completed).toEqual(['hedgehog-post', 'acorn-shop'])
  })

  it('preserves finaleSeen when setItem fails and stale storage has finaleSeen:false', () => {
    // Complete all 20 and mark finale seen in memory
    const allIds = ACTIVITIES.map(a => a.game)
    saveChapter({ completed: allIds, finaleSeen: true })
    // Now setItem fails — storage still has finaleSeen:true from the successful save
    const failSet = {
      getItem: (key: string) => localStorage.getItem(key),
      setItem: () => { throw new Error('QuotaExceeded') },
    }
    // Save again with finaleSeen:true but setItem throws
    saveChapter({ completed: allIds, finaleSeen: true }, failSet)
    // Corrupt stored data: same completions but finaleSeen:false
    localStorage.setItem('lg.adventure.lantern.v1', JSON.stringify({ v: 1, completed: allIds, finaleSeen: false }))
    // loadChapter reads stale storage with finaleSeen:false but must not lose session's true
    const ch = loadChapter()
    expect(ch.finaleSeen).toBe(true)
    expect(ch.completed).toEqual(allIds)
  })
})

describe('quest auto-selection and location-complete flow', () => {
  it('nextAtLocation selects the first incomplete activity in quest order', () => {
    // Complete 2 of 4 market activities
    let ch = fresh()
    ch = completeActivity(ch, 'acorn-shop')
    ch = completeActivity(ch, 'color-sort')
    const next = nextAtLocation(ch, 'market')
    expect(next).toBeDefined()
    expect(next!.game).toBe('how-many')
    // Not the one already completed
    expect(next!.game).not.toBe('acorn-shop')
    expect(next!.game).not.toBe('color-sort')
  })

  it('nextAtLocation returns undefined when all 4 at a location are done', () => {
    let ch = fresh()
    for (const a of activitiesAt('village')) ch = completeActivity(ch, a.game)
    expect(nextAtLocation(ch, 'village')).toBeUndefined()
    expect(locationComplete(ch, 'village')).toBe(true)
  })

  it('suggestedLocation advances to next incomplete location after completing one', () => {
    let ch = fresh()
    // Complete all village activities
    for (const a of activitiesAt('village')) ch = completeActivity(ch, a.game)
    // The suggested location should now be market (the next in quest order)
    expect(suggestedLocation(ch)).toBe('market')
    expect(nextSuggested(ch)?.location).toBe('market')
  })
})

describe('fox route cancellation and interruption', () => {
  it('foxRoute from same to same returns empty', () => {
    expect(foxRoute('river', 'river')).toEqual([])
  })

  it('foxRoute always returns valid intermediate positions (not NaN)', () => {
    const locs = LOCATIONS.map((l) => l.id)
    for (const from of locs) {
      for (const to of locs) {
        if (from === to) continue
        const route = foxRoute(from, to)
        for (const wp of route) {
          expect(Number.isFinite(wp.x)).toBe(true)
          expect(Number.isFinite(wp.y)).toBe(true)
        }
      }
    }
  })
})

describe('fixture storage isolation (review harness)', () => {
  it('saveChapter and loadChapter round-trip correctly with custom storage', () => {
    const mem: Record<string, string> = {}
    const storage = {
      getItem: (k: string) => mem[k] ?? null,
      setItem: (k: string, v: string) => { mem[k] = v },
    }
    const ch = { completed: ['hedgehog-post', 'acorn-shop'], finaleSeen: false }
    saveChapter(ch, storage)
    const loaded = loadChapter(storage)
    expect(loaded.completed).toEqual(ch.completed)
    expect(loaded.finaleSeen).toBe(false)
  })

  it('in-memory storage never writes to localStorage', () => {
    const before = localStorage.getItem(CHAPTER_KEY)
    const mem: Record<string, string> = {}
    const storage = {
      getItem: (k: string) => mem[k] ?? null,
      setItem: (k: string, v: string) => { mem[k] = v },
    }
    saveChapter({ completed: ['hedgehog-post'], finaleSeen: false }, storage)
    expect(localStorage.getItem(CHAPTER_KEY)).toBe(before)
  })
})

describe('scene path graph: village route topology', () => {
  it('routes from centre to envelope via left fork (not through right fork)', () => {
    const route = sceneRoute('village', null, 'hedgehog-post')
    expect(route.length).toBeGreaterThanOrEqual(2) // at least leftFork + envelope
    const lastNode = route[route.length - 1]
    expect(lastNode.x).toBe(43)
    expect(lastNode.y).toBe(70)
  })

  it('routes from centre to easel via right fork', () => {
    const route = sceneRoute('village', null, 'story-order')
    expect(route.length).toBeGreaterThanOrEqual(2) // rightFork + easel
    const lastNode = route[route.length - 1]
    expect(lastNode.x).toBe(76)
    expect(lastNode.y).toBe(75)
  })

  it('routes from envelope to basket through central and right fork (not direct)', () => {
    const route = sceneRoute('village', 'hedgehog-post', 'word-families')
    // envelope → leftFork → central → rightFork → basket
    expect(route.length).toBe(4)
    const lastNode = route[route.length - 1]
    expect(lastNode.x).toBe(77)
    expect(lastNode.y).toBe(59)
  })

  it('basket and easel share the right fork (from basket to easel is 2 steps)', () => {
    const route = sceneRoute('village', 'word-families', 'story-order')
    // basket → rightFork → easel
    expect(route.length).toBe(2)
  })

  it('returns to central when deselecting from an activity', () => {
    const route = sceneRoute('village', 'hedgehog-post', null)
    const lastNode = route[route.length - 1]
    expect(lastNode.x).toBe(49) // central
    expect(lastNode.y).toBe(57)
  })
})

describe('scene path graph: river route topology — bridge-connected banks', () => {
  it('all four river stations are reachable from the right hub', () => {
    for (const game of ['bridge-builder', 'lily-pads', 'shadow-match', 'maze-dash']) {
      const route = sceneRoute('river', null, game)
      expect(route.length, `${game} unreachable`).toBeGreaterThan(0)
      const feet = ACTIVITY_FOX_FEET[game]
      const last = route[route.length - 1]
      expect(last.x).toBe(feet.x)
      expect(last.y).toBe(feet.y)
    }
  })

  it('bridge-builder (left bank) route crosses the bridge (many waypoints)', () => {
    const route = sceneRoute('river', null, 'bridge-builder')
    // rightHub → rightPath1..3 → farBridge → bridgeDeck1..4 → leftStairs → plankStop = 10 nodes
    expect(route.length).toBe(10)
    // Destination on the left bank
    expect(route[route.length - 1].x).toBe(29)
  })

  it('lily-pads (left bank) route crosses the bridge then follows left trail', () => {
    const route = sceneRoute('river', null, 'lily-pads')
    // rightHub → bridge → leftStairs → leftTrail1..3 → lilyStop
    expect(route.length).toBeGreaterThanOrEqual(13)
    expect(route[route.length - 1].x).toBe(18)
    expect(route[route.length - 1].y).toBe(59)
  })

  it('bridge-builder to lily-pads does NOT return to right bank (stays on left side)', () => {
    const route = sceneRoute('river', 'bridge-builder', 'lily-pads')
    // plankStop → leftStairs → leftTrail1..3 → lilyStop
    expect(route.length).toBe(5)
    // No node should be on the far right side (x > 60)
    for (const node of route) {
      expect(node.x).toBeLessThanOrEqual(30)
    }
  })

  it('lily-pads to shadow-match returns via the bridge (reverse crossing)', () => {
    const route = sceneRoute('river', 'lily-pads', 'shadow-match')
    // lilyStop → leftTrail3..1 → leftStairs → bridgeDeck4..1 → farBridge → rightPath3..1 → rightHub → lanternStop
    expect(route.length).toBeGreaterThanOrEqual(10)
    // Must pass through bridge deck (nodes with y < 30)
    const bridgeNodes = route.filter((n) => n.y <= 28)
    expect(bridgeNodes.length).toBeGreaterThanOrEqual(3)
  })

  it('shadow-match (right bank, near hub) is a short route', () => {
    const route = sceneRoute('river', null, 'shadow-match')
    expect(route.length).toBe(1) // rightHub → lanternStop, direct adjacency
  })

  it('maze-dash (right bank, foreground) is a short route', () => {
    const route = sceneRoute('river', null, 'maze-dash')
    expect(route.length).toBe(1) // rightHub → mazeStop, direct adjacency
  })

  it('depth-aware heights decrease on the bridge', () => {
    const route = sceneRoute('river', null, 'bridge-builder')
    // Heights should decrease as fox goes up the perspective path, then increase near plankStop
    const hubH = route[0].h // first step out of hub
    const bridgeMinH = Math.min(...route.map((n) => n.h))
    expect(bridgeMinH).toBeLessThan(hubH)
    expect(bridgeMinH).toBeLessThanOrEqual(12) // bridge deck is h11
  })

  it('reverse route crosses the bridge back (same bridge deck nodes)', () => {
    const forward = sceneRoute('river', null, 'lily-pads')
    const reverse = sceneRoute('river', 'lily-pads', null)
    // Both routes must cross the bridge deck (nodes with y <= 28)
    const fwdBridge = forward.filter((n) => n.y <= 28)
    const revBridge = reverse.filter((n) => n.y <= 28)
    expect(fwdBridge.length).toBeGreaterThanOrEqual(3)
    expect(revBridge.length).toBeGreaterThanOrEqual(3)
    // Bridge deck nodes appear in reverse order
    for (let i = 0; i < Math.min(fwdBridge.length, revBridge.length); i++) {
      expect(revBridge[i].x).toBe(fwdBridge[fwdBridge.length - 1 - i].x)
    }
  })
})

describe('scene route: other locations use direct movement', () => {
  it('market returns a single-step direct route to the target', () => {
    const route = sceneRoute('market', null, 'acorn-shop')
    expect(route.length).toBe(1)
    expect(route[0].x).toBe(ACTIVITY_FOX_FEET['acorn-shop'].x)
  })

  it('meadow returns a single-step direct route', () => {
    const route = sceneRoute('meadow', null, 'rainbow-mix')
    expect(route.length).toBe(1)
  })

  it('deselecting returns to scene default', () => {
    const route = sceneRoute('market', 'acorn-shop', null)
    expect(route.length).toBe(1)
    expect(route[0].x).toBe(SCENE_FOX_DEFAULT.market.x)
  })
})

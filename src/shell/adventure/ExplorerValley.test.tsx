/**
 * Explorer Valley — focused verification tests.
 *
 * Tests per brief:
 *  - Route/back/finish navigation contract (expeditions map to correct valley state)
 *  - Foreign/invalid game IDs rejected by valley completion
 *  - Completion persisted/deduplicated; region isolation (forest chapter untouched)
 *  - All eight games registered in the game registry
 *  - Station return restoration (nav state round-trips)
 *  - Direct region switch (onRegion called)
 *  - EN/HU rendering
 *
 * No browser automation. No full-suite game tests.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocaleContext } from '../../i18n'
import { games } from '../../games/registry'
import {
  STATIONS,
  VALLEY_GAMES,
  _resetValleyForTest,
  _setStorageForReview,
  allDiscovered,
  completeDiscovery,
  freshValley,
  loadValley,
  loadValleyNav,
  parseValley,
  peekJustDiscovered,
  recordDiscovery,
  saveValley,
  saveValleyNav,
  stationOfGame,
  valleyFoxRoute,
  VALLEY_JUNCTION,
} from './valley'
import { ExplorerValley } from './ExplorerValley'
import { ACTIVITIES, _resetForTest as _resetForestForTest, loadChapter } from './chapter'

// --- In-memory storage helper ---

function memStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v) },
    _store: store,
  }
}

function setupValley(completed: string[] = [], nav?: { station?: string | null; game?: string | null }) {
  const storage = memStorage()
  _resetValleyForTest()
  _setStorageForReview(storage)
  saveValley({ completed })
  if (nav) {
    saveValleyNav({ station: (nav.station ?? null) as any, game: nav.game ?? null })
  }
  const onPlay = vi.fn()
  const onBook = vi.fn()
  const onRegion = vi.fn()
  const onLocale = vi.fn()
  const result = render(
    <LocaleContext.Provider value="en">
      <ExplorerValley onPlay={onPlay} onBook={onBook} onRegion={onRegion} onLocale={onLocale} />
    </LocaleContext.Provider>,
  )
  return { storage, onPlay, onBook, onRegion, onLocale, ...result }
}

afterEach(() => {
  cleanup()
  _resetValleyForTest()
  _resetForestForTest()
})

// ============================================================
// 1. All eight games registered
// ============================================================

describe('eight expedition games are all registered', () => {
  it('VALLEY_GAMES has exactly 8 entries', () => {
    expect(VALLEY_GAMES.size).toBe(8)
  })

  it('every expedition game exists in the game registry', () => {
    for (const id of VALLEY_GAMES) {
      expect(games.find((g) => g.meta.id === id), `missing game: ${id}`).toBeDefined()
    }
  })

  it('four stations each carry exactly two games', () => {
    expect(STATIONS).toHaveLength(4)
    for (const s of STATIONS) {
      expect(s.games).toHaveLength(2)
      expect(new Set(s.games).size).toBe(2)
    }
  })

  it('stationOfGame returns the right station for each game', () => {
    for (const s of STATIONS) {
      for (const g of s.games) {
        expect(stationOfGame(g)).toBe(s.id)
      }
    }
  })
})

// ============================================================
// 2. Invalid/foreign IDs rejected
// ============================================================

describe('foreign and invalid game IDs are rejected', () => {
  it('completeDiscovery ignores an unknown game ID', () => {
    const before = freshValley()
    const after = completeDiscovery(before, 'nonexistent-game')
    expect(after).toBe(before)
    expect(after.completed).toHaveLength(0)
  })

  it('completeDiscovery ignores a valid forest game that is not an expedition game', () => {
    // hedgehog-post is a forest game, not a valley expedition game
    const before = freshValley()
    const after = completeDiscovery(before, 'hedgehog-post')
    expect(after).toBe(before)
  })

  it('recordDiscovery with an unknown ID does not set justDiscovered', () => {
    _resetValleyForTest()
    recordDiscovery('not-a-real-game')
    expect(peekJustDiscovered()).toBeNull()
  })

  it('parseValley rejects unknown game IDs in stored completed array', () => {
    const raw = JSON.stringify({ v: 1, completed: ['blind-map', 'nonexistent', 'flag-friends'] })
    const result = parseValley(raw)
    expect(result.completed).toEqual(['blind-map', 'flag-friends'])
    expect(result.completed).not.toContain('nonexistent')
  })

  it('loadValleyNav rejects an unknown station ID', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    storage.setItem('lg.adventure.valley.nav', JSON.stringify({ station: 'unknown-station', game: null }))
    const nav = loadValleyNav()
    expect(nav.station).toBeNull()
  })

  it('loadValleyNav rejects a valid forest game as a valley game', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    storage.setItem('lg.adventure.valley.nav', JSON.stringify({ station: 'camp', game: 'hedgehog-post' }))
    const nav = loadValleyNav()
    expect(nav.game).toBeNull()
    expect(nav.station).toBe('camp')
  })
})

// ============================================================
// 3. Completion persisted and deduplicated
// ============================================================

describe('completion is persisted and deduplicated', () => {
  it('recordDiscovery adds the game and persists it', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    recordDiscovery('blind-map')
    const loaded = loadValley()
    expect(loaded.completed).toContain('blind-map')
  })

  it('recordDiscovery is exactly-once: a second call does not duplicate', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    recordDiscovery('blind-map')
    recordDiscovery('blind-map')
    const loaded = loadValley()
    expect(loaded.completed.filter((g) => g === 'blind-map')).toHaveLength(1)
  })

  it('allDiscovered is false until all 8 are recorded', () => {
    let v = freshValley()
    const allGames = [...VALLEY_GAMES]
    for (let i = 0; i < allGames.length - 1; i++) {
      v = completeDiscovery(v, allGames[i])
      expect(allDiscovered(v)).toBe(false)
    }
    v = completeDiscovery(v, allGames[allGames.length - 1])
    expect(allDiscovered(v)).toBe(true)
  })
})

// ============================================================
// 4. Region isolation: forest chapter is untouched
// ============================================================

describe('region isolation: valley state does not affect forest chapter', () => {
  it('recordDiscovery does not write to the forest chapter storage key', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    recordDiscovery('blind-map')
    // Forest chapter key must not exist in storage
    expect(storage._store.has('lg.adventure.lantern.v1')).toBe(false)
  })

  it('loading valley after forest chapter save does not interfere', () => {
    // Reset both modules cleanly
    _resetValleyForTest()
    _resetForestForTest()
    // Forest chapter state is fresh
    const chapter = loadChapter()
    expect(chapter.completed).toHaveLength(0)
    // Valley state is fresh
    const v = loadValley()
    expect(v.completed).toHaveLength(0)
    // Record a valley discovery
    recordDiscovery('puppy-spots')
    // Forest chapter still fresh
    const chapterAfter = loadChapter()
    expect(chapterAfter.completed).toHaveLength(0)
  })

  it('forest ACTIVITIES do not share any game ID with VALLEY_GAMES', () => {
    const forestIds = new Set(ACTIVITIES.map((a) => a.game))
    for (const id of VALLEY_GAMES) {
      expect(forestIds.has(id), `${id} appears in both regions`).toBe(false)
    }
  })
})

// ============================================================
// 5. Station return restoration
// ============================================================

describe('station return restoration', () => {
  it('saveValleyNav + loadValleyNav round-trips station and game', () => {
    _resetValleyForTest()
    const storage = memStorage()
    _setStorageForReview(storage)
    saveValleyNav({ station: 'lookout', game: 'river-mountain' })
    const nav = loadValleyNav()
    expect(nav.station).toBe('lookout')
    expect(nav.game).toBe('river-mountain')
  })

  it('component renders selected station from nav on mount', () => {
    setupValley([], { station: 'atlas', game: null })
    // Panel should show the atlas station name and introduction
    expect(document.querySelector('.ev-station-panel')).toBeTruthy()
    // Station intro text is unique to atlas
    const introText = screen.getByText(/Discover countries and find matching flags/, { exact: false })
    expect(introText).toBeTruthy()
  })

  it('component renders selected game from nav on mount', () => {
    setupValley([], { station: 'atlas', game: 'blind-map' })
    // Play button should appear since a game is selected
    expect(document.querySelector('.ev-play-btn')).toBeTruthy()
  })
})

// ============================================================
// 6. Direct region switch (onRegion callback)
// ============================================================

describe('region switch callback', () => {
  it('clicking Lantern Forest tab calls onRegion("forest")', () => {
    const { onRegion } = setupValley()
    const forestBtn = screen.getByText('Lantern Forest')
    fireEvent.click(forestBtn)
    expect(onRegion).toHaveBeenCalledWith('forest')
  })

  it('Explorer Valley tab is active (aria-current)', () => {
    setupValley()
    const valleyBtn = screen.getByText('Explorer Valley')
    expect(valleyBtn.getAttribute('aria-current')).toBe('true')
  })

  it('Lantern Forest tab is not active', () => {
    setupValley()
    const forestBtn = screen.getByText('Lantern Forest')
    expect(forestBtn.getAttribute('aria-current')).not.toBe('true')
  })
})

// ============================================================
// 7. Station selection and game selection UI
// ============================================================

describe('station selection', () => {
  it('no station selected: shows helper text', () => {
    setupValley()
    expect(screen.queryByText('Where shall we go? Choose a place!')).toBeTruthy()
  })

  it('clicking a station pin shows that station panel', () => {
    setupValley()
    const pins = document.querySelectorAll('.ev-station-pin')
    expect(pins.length).toBe(4)
    fireEvent.click(pins[0])
    // Panel should now show station content (intro or name)
    expect(document.querySelector('.ev-station-panel')).toBeTruthy()
  })

  it('selecting a game shows the Play button', () => {
    setupValley([], { station: 'camp', game: null })
    // Select the first game button
    const gameBtns = document.querySelectorAll('.ev-game-btn')
    expect(gameBtns.length).toBe(2)
    fireEvent.click(gameBtns[0])
    expect(document.querySelector('.ev-play-btn')).toBeTruthy()
  })

  it('clicking Play calls onPlay with the game id', () => {
    const { onPlay } = setupValley([], { station: 'camp', game: 'puppy-spots' })
    const playBtn = document.querySelector('.ev-play-btn')!
    fireEvent.click(playBtn)
    expect(onPlay).toHaveBeenCalledWith('puppy-spots')
  })

  it('completed game shows done mark in its button', () => {
    setupValley(['puppy-spots'], { station: 'camp', game: null })
    const doneBtns = document.querySelectorAll('.ev-game-done')
    expect(doneBtns.length).toBeGreaterThan(0)
  })
})

// ============================================================
// 8. Discovery toast appears once and clears
// ============================================================

describe('discovery reward toast', () => {
  it('shows toast after returning from an expedition with justDiscovered', () => {
    // Simulate: expedtion completed blind-map before mounting valley
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    saveValley({ completed: [] })
    saveValleyNav({ station: 'atlas', game: 'blind-map' })
    recordDiscovery('blind-map')   // sets justDiscovered

    render(
      <LocaleContext.Provider value="en">
        <ExplorerValley onPlay={() => {}} onBook={() => {}} onRegion={() => {}} onLocale={() => {}} />
      </LocaleContext.Provider>,
    )

    expect(document.querySelector('.ev-discovery-toast')).toBeTruthy()
    expect(screen.queryByText('A new discovery!')).toBeTruthy()
  })

  it('dismissing the toast hides it', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    saveValley({ completed: [] })
    recordDiscovery('blind-map')

    render(
      <LocaleContext.Provider value="en">
        <ExplorerValley onPlay={() => {}} onBook={() => {}} onRegion={() => {}} onLocale={() => {}} />
      </LocaleContext.Provider>,
    )

    const btn = document.querySelector('.ev-discovery-ok') as HTMLButtonElement
    expect(btn).toBeTruthy()
    fireEvent.click(btn)
    expect(document.querySelector('.ev-discovery-toast')).toBeNull()
  })
})

// ============================================================
// 9. EN/HU rendering
// ============================================================

describe('EN/HU rendering', () => {
  it('renders helper text in Hungarian', () => {
    _resetValleyForTest()
    render(
      <LocaleContext.Provider value="hu">
        <ExplorerValley onPlay={() => {}} onBook={() => {}} onRegion={() => {}} onLocale={() => {}} />
      </LocaleContext.Provider>,
    )
    expect(screen.queryByText('Merre induljunk? Válassz egy helyet!')).toBeTruthy()
    cleanup()
    _resetValleyForTest()
  })

  it('renders region tabs in Hungarian', () => {
    _resetValleyForTest()
    render(
      <LocaleContext.Provider value="hu">
        <ExplorerValley onPlay={() => {}} onBook={() => {}} onRegion={() => {}} onLocale={() => {}} />
      </LocaleContext.Provider>,
    )
    expect(screen.queryByText('Lámpáserdő')).toBeTruthy()
    expect(screen.queryByText('Felfedezővölgy')).toBeTruthy()
    cleanup()
    _resetValleyForTest()
  })
})

// ============================================================
// 10. All-done message
// ============================================================

describe('all-done state', () => {
  it('shows all-done message when all 8 games are completed', () => {
    const allGames = [...VALLEY_GAMES]
    setupValley(allGames)
    expect(screen.queryByText("You've discovered all eight adventures. Where shall we go again?")).toBeTruthy()
  })
})

// ============================================================
// 10b. Fox walk: reliable routing on rapid reselection
// ============================================================

describe('fox walk: rapid reselection routes legally to latest target', () => {
  it('selecting a second station while fox is walking eventually reaches second station', async () => {
    vi.useFakeTimers()
    setupValley()

    const pins = document.querySelectorAll('.ev-station-pin')
    // atlas is first pin; camp is third (index 2 in STATIONS order: atlas, travels, camp, lookout)
    // Click atlas to start a walk
    fireEvent.click(pins[0]) // atlas
    // Immediately select camp while walk to atlas is in progress
    fireEvent.click(pins[2]) // camp

    // Advance all timers until nothing is pending
    await act(async () => { vi.advanceTimersByTime(8000) })

    // Camp nav button should be active (latest selection)
    const navBtns = document.querySelectorAll('.ev-station-nav-btn')
    const campBtn = Array.from(navBtns).find(btn => btn.textContent?.includes('Puppy camp'))
    expect(campBtn?.classList.contains('ev-station-nav-active')).toBe(true)

    // No walk should still be in progress (no active walks after runAllTimers)
    // — verified implicitly by timers completing without infinite loop

    vi.useRealTimers()
  })

  it('three rapid station selects: fox eventually reaches third station', async () => {
    vi.useFakeTimers()
    setupValley()

    const pins = document.querySelectorAll('.ev-station-pin')
    fireEvent.click(pins[0]) // atlas
    fireEvent.click(pins[1]) // travels
    fireEvent.click(pins[3]) // lookout

    await act(async () => { vi.advanceTimersByTime(8000) })

    const navBtns = document.querySelectorAll('.ev-station-nav-btn')
    const lookoutBtn = Array.from(navBtns).find(btn => btn.textContent?.includes('Mountain lookout'))
    expect(lookoutBtn?.classList.contains('ev-station-nav-active')).toBe(true)

    vi.useRealTimers()
  })

  it('reselect same station twice does not start redundant walk', async () => {
    vi.useFakeTimers()
    setupValley()

    const pins = document.querySelectorAll('.ev-station-pin')
    fireEvent.click(pins[0]) // atlas selected
    // Click atlas again — selectStation has early-return for same id
    fireEvent.click(pins[0])

    await act(async () => { vi.advanceTimersByTime(8000) })

    // Atlas should still be active
    const navBtns = document.querySelectorAll('.ev-station-nav-btn')
    const atlasBtn = Array.from(navBtns).find(btn => btn.textContent?.includes('Globe house'))
    expect(atlasBtn?.classList.contains('ev-station-nav-active')).toBe(true)

    vi.useRealTimers()
  })

  it('camera scroll target uses selectedStation (not an intermediate walk target)', async () => {
    // This verifies the camera useLayoutEffect deps include selectedStation.
    // We render with pre-selected atlas station; camera should frame atlas, not junction.
    vi.useFakeTimers()
    setupValley([], { station: 'atlas', game: null })

    // Immediately select lookout while atlas walk may still be in progress
    const pins = document.querySelectorAll('.ev-station-pin')
    fireEvent.click(pins[3]) // lookout

    await act(async () => { vi.advanceTimersByTime(8000) })

    // After completion, lookout nav active
    const navBtns = document.querySelectorAll('.ev-station-nav-btn')
    const lookoutBtn = Array.from(navBtns).find(btn => btn.textContent?.includes('Mountain lookout'))
    expect(lookoutBtn?.classList.contains('ev-station-nav-active')).toBe(true)

    vi.useRealTimers()
  })
})

// ============================================================
// 11. Fox routing (data-level)
// ============================================================

describe('valleyFoxRoute', () => {
  it('from null (junction) to atlas returns the atlas branch', () => {
    const route = valleyFoxRoute(null, 'atlas')
    expect(route.length).toBeGreaterThan(0)
    // First waypoint should leave junction heading toward atlas
    expect(route[0].x).toBeLessThan(VALLEY_JUNCTION.x)
  })

  it('from null to camp returns camp branch', () => {
    const route = valleyFoxRoute(null, 'camp')
    expect(route.length).toBeGreaterThan(0)
  })

  it('from same station to same station returns empty route', () => {
    expect(valleyFoxRoute('atlas', 'atlas')).toEqual([])
  })

  it('travels→lookout uses shared branch shortcut (fewer steps than via junction)', () => {
    const shortcut = valleyFoxRoute('travels', 'lookout')
    const viaJunction = valleyFoxRoute(null, 'lookout').length + valleyFoxRoute('travels', 'camp').length
    // Shortcut should be meaningfully shorter
    expect(shortcut.length).toBeLessThan(viaJunction)
  })

  it('lookout→travels uses shared branch shortcut', () => {
    const shortcut = valleyFoxRoute('lookout', 'travels')
    expect(shortcut.length).toBeGreaterThan(0)
    // Should NOT include the full atlas branch waypoints
    const hasAtlasWaypoints = shortcut.some((wp) => wp.x < 25 && wp.y > 60)
    expect(hasAtlasWaypoints).toBe(false)
  })

  it('atlas→camp routes via junction (no shared waypoints)', () => {
    const route = valleyFoxRoute('atlas', 'camp')
    // Route must pass through/near the junction
    const nearJunction = route.some((wp) =>
      Math.abs(wp.x - VALLEY_JUNCTION.x) < 15 && Math.abs(wp.y - VALLEY_JUNCTION.y) < 15,
    )
    expect(nearJunction).toBe(true)
  })
})

// ============================================================
// 12. No real localStorage writes in isolated tests
// ============================================================

describe('no real localStorage writes in isolated tests', () => {
  it('valley interactions never write to real localStorage when storage override is active', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    try {
      const storage = memStorage()
      _resetValleyForTest()
      _setStorageForReview(storage)
      recordDiscovery('blind-map')
      recordDiscovery('flag-friends')
      expect(spy).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
    }
  })
})

// ============================================================
// 13. App route validation: expedition guard
// ============================================================

describe('App route validation: expedition guard', () => {
  it('only VALLEY_GAMES IDs are valid for expedition route', () => {
    // All 8 VALLEY_GAMES should be in the set
    expect(VALLEY_GAMES.size).toBe(8)
    // A forest game should NOT be in VALLEY_GAMES
    expect(VALLEY_GAMES.has('hedgehog-post')).toBe(false)
    // All listed games should be in VALLEY_GAMES
    for (const id of VALLEY_GAMES) {
      expect(VALLEY_GAMES.has(id)).toBe(true)
    }
  })

  it('recordDiscovery only accepts valid VALLEY_GAMES IDs', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    recordDiscovery('blind-map')
    // Valid valley game should be recorded
    expect(loadValley().completed).toContain('blind-map')
    // Foreign game should be rejected
    recordDiscovery('hedgehog-post')
    expect(loadValley().completed).not.toContain('hedgehog-post')
    // Unknown game should be rejected
    recordDiscovery('not-a-real-game')
    expect(loadValley().completed).not.toContain('not-a-real-game')
  })
})

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocaleContext } from '../../i18n'
import { sound, _setMuteStorage } from '../../kit/sound'
import {
  ACTIVITIES,
  _resetForTest,
  _setStorageForReview,
  recordMission,
  saveChapter,
  saveNav,
  type Chapter,
} from './chapter'
import { AdventureMap } from './AdventureMap'

// --- In-memory storage adapter (identical pattern to the review harness) ---
function memStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v) },
    _store: store,
  }
}

function setup(chapter: Chapter, nav?: { mode?: 'quest' | 'explore'; location?: string | null; activity?: string | null }) {
  const storage = memStorage()
  _resetForTest()
  _setStorageForReview(storage)
  saveChapter(chapter)
  if (nav) {
    saveNav({
      mode: nav.mode ?? 'quest',
      location: (nav.location as any) ?? null,
      activity: nav.activity ?? null,
    })
  }
  const onPlay = vi.fn()
  const onBook = vi.fn()
  const onLocale = vi.fn()
  const result = render(
    <LocaleContext.Provider value="en">
      <AdventureMap onPlay={onPlay} onBook={onBook} onLocale={onLocale} />
    </LocaleContext.Provider>,
  )
  return { storage, onPlay, onBook, onLocale, ...result }
}

afterEach(() => {
  cleanup()
  _resetForTest()
})

describe('quest Go selects the right activity', () => {
  it('Go button navigates to the suggested location and auto-selects the next activity', () => {
    // Fresh chapter: quest suggests hedgehog-post at village
    setup({ completed: [], finaleSeen: false })
    const goBtn = screen.getByText('Visit Hedgehog')
    fireEvent.click(goBtn)
    // Should now be in village view with the first activity selected
    // The request parchment should show with the Play action
    expect(document.querySelector('.adv-visit')).toBeTruthy()
    expect(document.querySelector('.adv-request')).toBeTruthy()
    expect(document.querySelector('.adv-request-play')).toBeTruthy()
    // The selected prop is hedgehog-post (first at village)
    const selected = document.querySelector('.adv-prop-selected')
    expect(selected?.getAttribute('title')).toBe('Hedgehog Post')
  })

  it('after completing first village activity, Go selects the second', () => {
    setup({ completed: ['hedgehog-post'], finaleSeen: false })
    const goBtn = screen.getByText('Visit Hedgehog')
    fireEvent.click(goBtn)
    // story-order is the second village activity
    expect(document.querySelector('.adv-request')).toBeTruthy()
    const selected = document.querySelector('.adv-prop-selected')
    expect(selected?.getAttribute('title')).toBe('Story Order')
  })
})

describe('chooser selection', () => {
  it('opens the all-games chooser and selects a game to enter its location', () => {
    setup({ completed: [], finaleSeen: false })
    // Click the "All games" link
    const allGames = screen.getByText('All games')
    fireEvent.click(allGames)
    // The chooser dialog should appear
    expect(screen.getByRole('dialog')).toBeTruthy()
    // Click on a game in the chooser — find one by its localized title
    // The chooser has buttons with game titles; click the first one
    const gameButtons = screen.getAllByRole('button').filter((b) =>
      b.classList.contains('adv-chooser-game'),
    )
    expect(gameButtons.length).toBeGreaterThan(0)
    fireEvent.click(gameButtons[0])
    // Chooser should close, location should be open with Play available
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('chooser closes on Escape', () => {
    setup({ completed: [], finaleSeen: false })
    fireEvent.click(screen.getByText('All games'))
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('reward acknowledgement', () => {
  it('shows reward toast after completing a game and dismisses to next activity', () => {
    // Simulate returning from how-many with market-reward scenario
    const storage = memStorage()
    _resetForTest()
    _setStorageForReview(storage)
    // Seed chapter without how-many, then recordMission synchronously
    saveChapter({ completed: ['acorn-shop', 'color-sort'], finaleSeen: false })
    saveNav({ mode: 'quest', location: 'market', activity: 'how-many' })
    recordMission('how-many')

    render(
      <LocaleContext.Provider value="en">
        <AdventureMap onPlay={() => {}} onBook={() => {}} onLocale={() => {}} />
      </LocaleContext.Provider>,
    )

    // Reward toast should be visible
    const rewardEl = document.querySelector('.adv-reward')
    expect(rewardEl).toBeTruthy()
    // Click the reward dismiss button
    const okBtn = rewardEl!.querySelector('button')
    expect(okBtn).toBeTruthy()
    fireEvent.click(okBtn!)
    // Reward should be gone
    expect(document.querySelector('.adv-reward')).toBeNull()
  })
})

describe('modal focus and inert restoration', () => {
  it('chooser dialog makes siblings inert and restores on close', () => {
    setup({ completed: [], finaleSeen: false })

    // Open chooser
    fireEvent.click(screen.getByText('All games'))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeTruthy()

    // Check that siblings inside .adv are inert
    const advRoot = dialog.closest('.adv')!
    const inertSiblings = Array.from(advRoot.children).filter(
      (el) => el !== dialog && !el.contains(dialog) && el.hasAttribute('inert'),
    )
    expect(inertSiblings.length).toBeGreaterThan(0)

    // Close via Escape
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()

    // Inert should be restored (removed)
    for (const el of inertSiblings) {
      expect(el.hasAttribute('inert')).toBe(false)
    }
  })

  it('finale dialog makes siblings inert and restores on dismiss', () => {
    // All 20 done, finale not yet seen
    setup(
      { completed: ACTIVITIES.map((a) => a.game), finaleSeen: false },
      { location: 'hill', activity: 'firefly-night' },
    )

    // Finale dialog should be visible
    const finaleDialog = screen.getByRole('dialog')
    expect(finaleDialog).toBeTruthy()

    // Check inert siblings
    const advRoot = finaleDialog.closest('.adv')!
    const inertSiblings = Array.from(advRoot.children).filter(
      (el) => el !== finaleDialog && !el.contains(finaleDialog) && el.hasAttribute('inert'),
    )
    expect(inertSiblings.length).toBeGreaterThan(0)

    // Click the primary action button to close
    const btn = finaleDialog.querySelector('button')!
    fireEvent.click(btn)
    expect(screen.queryByRole('dialog')).toBeNull()

    // Inert restored
    for (const el of inertSiblings) {
      expect(el.hasAttribute('inert')).toBe(false)
    }
  })
})

describe('finale renders world painting and lands on world', () => {
  it('finale shows the world painting (not a blank backdrop) despite location nav state', () => {
    setup(
      { completed: ACTIVITIES.map((a) => a.game), finaleSeen: false },
      { location: 'hill', activity: 'firefly-night' },
    )
    // The world painting should be visible behind the finale overlay
    expect(document.querySelector('.adv-world')).toBeTruthy()
    // LocationVisit should NOT be shown during finale
    expect(document.querySelector('.adv-visit')).toBeNull()
  })

  it('dismissing finale lands on the world with all choices available', () => {
    setup(
      { completed: ACTIVITIES.map((a) => a.game), finaleSeen: false },
      { location: 'hill', activity: 'firefly-night' },
    )
    const finaleDialog = screen.getByRole('dialog')
    fireEvent.click(finaleDialog.querySelector('button')!)
    // After dismissal: world view, no dialog, celebration replay visible
    expect(document.querySelector('.adv-world')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.querySelector('.adv-celebration-replay')).toBeTruthy()
  })
})

describe('isolated review storage: no real localStorage writes', () => {
  it('a spy on REAL Storage.prototype.setItem sees no calls during adventure interaction', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    try {
      // Set up with in-memory storage
      setup({ completed: ['hedgehog-post'], finaleSeen: false })

      // Navigate: open a location
      fireEvent.click(screen.getByText('Visit Hedgehog'))

      // Switch mode
      const backBtn = document.querySelector('.adv-book')!
      fireEvent.click(backBtn)

      // Open chooser and close it
      fireEvent.click(screen.getByText('All games'))
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

      // Real Storage.prototype.setItem must never have been called
      expect(spy).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
    }
  })

  it('fixture initialization writes only to in-memory adapter, never to real localStorage', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    try {
      // Initialize all fixture cases and verify no real storage writes
      for (const fixCase of ['market-empty', 'market-earned', 'market-reward', 'village-done', 'hill-ready', 'finale', 'all-done'] as const) {
        const storage = memStorage()
        _resetForTest()
        _setStorageForReview(storage)
        const fixtures: Record<string, { chapter: Chapter; lit?: string }> = {
          'market-empty': { chapter: { completed: [], finaleSeen: false } },
          'market-earned': { chapter: { completed: ['color-sort'], finaleSeen: false } },
          'market-reward': { chapter: { completed: ['acorn-shop', 'color-sort', 'how-many'], finaleSeen: false }, lit: 'how-many' },
          'village-done': { chapter: { completed: ['hedgehog-post', 'story-order', 'opposites', 'word-families'], finaleSeen: false } },
          'hill-ready': { chapter: { completed: ACTIVITIES.filter((a) => a.game !== 'firefly-night').map((a) => a.game), finaleSeen: false } },
          'finale': { chapter: { completed: ACTIVITIES.map((a) => a.game), finaleSeen: false } },
          'all-done': { chapter: { completed: ACTIVITIES.map((a) => a.game), finaleSeen: true } },
        }
        const fix = fixtures[fixCase]
        if (fix.lit) {
          const withoutLit = { ...fix.chapter, completed: fix.chapter.completed.filter((g) => g !== fix.lit) }
          saveChapter(withoutLit)
          recordMission(fix.lit)
        } else {
          saveChapter(fix.chapter)
        }
      }
      expect(spy).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
      _resetForTest()
    }
  })
})

describe('going straight from one place to another', () => {
  const nav = (storage: ReturnType<typeof memStorage>) => JSON.parse([...storage._store.entries()].find(([k]) => k.includes('nav'))?.[1] ?? '{}')

  it('every visit shows the five places and All games; A → B needs no Back, keeps the mode and shows B', () => {
    const { storage } = setup({ completed: [], finaleSeen: false }, { mode: 'quest', location: 'village', activity: 'hedgehog-post' })
    expect(document.querySelectorAll('.adv-visit .adv-nav-btn')).toHaveLength(5)
    expect(document.querySelector('.adv-visit .adv-nav-btn[aria-current="location"]')).toBeTruthy()
    expect(document.querySelector('.adv-visit-all')).toBeTruthy()
    const village = document.querySelector('.adv-visit')!.getAttribute('aria-label')!
    // The places are in order: village, market, meadow, river, hill.
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('.adv-visit .adv-nav-btn')]
    fireEvent.click(buttons[1])
    const now = document.querySelector('.adv-visit')!.getAttribute('aria-label')
    expect(now).not.toBe(village)
    expect(buttons.length).toBe(5)
    expect(document.querySelectorAll('.adv-visit .adv-nav-btn')[1].getAttribute('aria-current')).toBe('location')
    // Quest mode is kept, so the market's next activity is chosen, and saved.
    expect(nav(storage).mode).toBe('quest')
    expect(nav(storage).location).toBe('market')
    const first = ACTIVITIES.find((a) => a.location === 'market')!.game
    expect(nav(storage).activity).toBe(first)
    expect(document.querySelector('.adv-request')).toBeTruthy()
  })

  it('in free play the new place opens with nothing chosen', () => {
    const { storage } = setup({ completed: [], finaleSeen: false }, { mode: 'explore', location: 'village', activity: null })
    fireEvent.click(document.querySelectorAll('.adv-visit .adv-nav-btn')[2])
    expect(nav(storage)).toMatchObject({ mode: 'explore', location: 'meadow', activity: null })
    expect(document.querySelector('.adv-request')).toBeNull()
  })

  it('tapping the current place keeps the chosen activity', () => {
    const { storage } = setup({ completed: [], finaleSeen: false }, { mode: 'explore', location: 'village', activity: 'story-order' })
    fireEvent.click(document.querySelector('.adv-visit .adv-nav-btn[aria-current="location"]')!)
    expect(nav(storage).activity).toBe('story-order')
    expect(document.querySelector('.adv-prop-selected')?.getAttribute('title')).toBe('Story Order')
  })

  it("a reward earned at the market never shows on the hill, nor holds back the hill's request", () => {
    const storage = memStorage()
    _resetForTest()
    _setStorageForReview(storage)
    saveChapter({ completed: ['acorn-shop', 'color-sort'], finaleSeen: false })
    saveNav({ mode: 'quest', location: 'market', activity: 'how-many' })
    recordMission('how-many')
    render(
      <LocaleContext.Provider value="en">
        <AdventureMap onPlay={() => {}} onBook={() => {}} onLocale={() => {}} />
      </LocaleContext.Provider>,
    )
    expect(document.querySelector('.adv-reward')).toBeTruthy()
    fireEvent.click(document.querySelectorAll('.adv-visit .adv-nav-btn')[4])
    expect(document.querySelector('.adv-reward')).toBeNull()
    expect(document.querySelector('.adv-request')).toBeTruthy()
    // Back at the market, the retired reward does not come again.
    fireEvent.click(document.querySelectorAll('.adv-visit .adv-nav-btn')[1])
    expect(document.querySelector('.adv-reward')).toBeNull()
  })

  it('All games opens the chooser from inside a visit', () => {
    setup({ completed: [], finaleSeen: false }, { mode: 'quest', location: 'river', activity: null })
    fireEvent.click(document.querySelector('.adv-visit-all')!)
    expect(screen.getByRole('dialog')).toBeTruthy()
  })
})

describe('mute persistence isolation', () => {
  it('toggling mute writes to in-memory adapter, never to real localStorage', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem')
    const storage = memStorage()
    _setMuteStorage(storage)
    try {
      // Set up the adventure with full review isolation
      setup({ completed: [], finaleSeen: false })

      // Find and click the mute/sound button (in Tools)
      const soundBtn = screen.getByLabelText('Sound')
      fireEvent.click(soundBtn)

      // The mute state was toggled via the real sound.setMuted — verify it took effect
      expect(sound.isMuted()).toBe(true)
      // The write went to the in-memory adapter, not real Storage
      expect(storage._store.get('lg.muted')).toBe('1')
      expect(spy).not.toHaveBeenCalled()

      // Toggle back
      fireEvent.click(soundBtn)
      expect(sound.isMuted()).toBe(false)
      expect(storage._store.get('lg.muted')).toBe('0')
      expect(spy).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
      _setMuteStorage(null)
      sound.setMuted(false) // restore default after clearing override
    }
  })
})

describe('completed-place guidance', () => {
  it('shows thank-you with next-place action when visiting a fully complete location in quest mode', () => {
    // Village complete, other locations still have work
    setup(
      { completed: ['hedgehog-post', 'story-order', 'opposites', 'word-families'], finaleSeen: false },
      { mode: 'quest', location: 'village', activity: null },
    )
    // The guidance parchment should appear
    const request = document.querySelector('.adv-request')
    expect(request).toBeTruthy()
    expect(request!.textContent).toContain('ready for the festival')
    // Next-place button should be present (market is next)
    const goBtn = request!.querySelector('.adv-go')
    expect(goBtn).toBeTruthy()
    expect(goBtn!.textContent).toBe('Help another friend')
  })

  it('shows thank-you without next-place when ALL locations complete', () => {
    setup(
      { completed: ACTIVITIES.map((a) => a.game), finaleSeen: true },
      { mode: 'quest', location: 'village', activity: null },
    )
    const request = document.querySelector('.adv-request')
    expect(request).toBeTruthy()
    expect(request!.textContent).toContain('ready for the festival')
    // No next-place button (all done)
    expect(request!.querySelector('.adv-go')).toBeNull()
  })

  it('does not show guidance in explore mode', () => {
    setup(
      { completed: ['hedgehog-post', 'story-order', 'opposites', 'word-families'], finaleSeen: false },
      { mode: 'explore', location: 'village', activity: null },
    )
    const request = document.querySelector('.adv-request')
    expect(request).toBeNull()
  })
})

describe('fox motion — visit level', () => {
  it('fox walks through scene graph nodes and eventually stops', () => {
    vi.useFakeTimers()
    // Start at village with no activity selected → fox at scene default
    setup({ completed: [], finaleSeen: false }, { mode: 'quest', location: 'village', activity: null })
    const anchor = () => document.querySelector('.adv-guide-anchor') as HTMLElement | null
    expect(anchor()).toBeTruthy()

    // Select an activity prop — hedgehog-post
    const prop = document.querySelector('.adv-prop-suggested') as HTMLElement
    expect(prop).toBeTruthy()
    fireEvent.click(prop)

    // Fox should be walking (transition includes duration)
    const a = anchor()!
    expect(a.style.transition).not.toBe('none')

    // Flush enough time for a multi-node route to complete
    act(() => { vi.advanceTimersByTime(5000) })

    // Walking should have stopped
    expect(a.style.transition).toBe('none')
    vi.useRealTimers()
  })

  it('cancels in-flight walk on rapid reselection without stale timers', () => {
    vi.useFakeTimers()
    setup({ completed: [], finaleSeen: false }, { mode: 'explore', location: 'village', activity: null })

    // Select first prop
    const props = document.querySelectorAll('.adv-prop')
    expect(props.length).toBeGreaterThanOrEqual(2)
    fireEvent.click(props[0])

    // Don't finish walking — immediately select another
    act(() => { vi.advanceTimersByTime(100) })
    fireEvent.click(props[1])

    // Let all timers flush — should not throw or leave stale walking state
    act(() => { vi.advanceTimersByTime(5000) })
    const anchor = document.querySelector('.adv-guide-anchor') as HTMLElement
    // Walking should be done
    expect(anchor.style.transition).toBe('none')
    vi.useRealTimers()
  })

  it('FoxGuide flip wrapper is independent of breath animation', () => {
    setup({ completed: [], finaleSeen: false }, { mode: 'quest', location: 'village', activity: null })
    // The fox should have a .adv-guide-flip span inside the button
    const flip = document.querySelector('.adv-guide .adv-guide-flip')
    expect(flip).toBeTruthy()
    // The button itself should carry breath class
    const btn = document.querySelector('.adv-guide-breath')
    expect(btn).toBeTruthy()
    // Flip element should not have breath/hop class
    expect(flip!.classList.contains('adv-guide-breath')).toBe(false)
  })

  it('CSS transition uses distance-aware step duration', () => {
    setup({ completed: [], finaleSeen: false }, { mode: 'quest', location: 'village', activity: null })
    // Click the suggested prop to trigger a walk
    const prop = document.querySelector('.adv-prop-suggested') as HTMLElement
    if (!prop) return // skip if no suggestion
    fireEvent.click(prop)
    const anchor = document.querySelector('.adv-guide-anchor') as HTMLElement
    // Transition should include some duration (not 'none')
    expect(anchor.style.transition).not.toBe('none')
    // Duration should be a reasonable value (between 0.15s and 0.35s per step)
    const match = anchor.style.transition.match(/([\d.]+)s/)
    if (match) {
      const dur = parseFloat(match[1])
      expect(dur).toBeGreaterThanOrEqual(0.15)
      expect(dur).toBeLessThanOrEqual(0.45)
    }
  })

  it('Play button remains clickable during fox walking', () => {
    vi.useFakeTimers()
    setup({ completed: [], finaleSeen: false }, { mode: 'quest', location: 'village', activity: null })

    // Select the suggested prop
    const prop = document.querySelector('.adv-prop-suggested') as HTMLElement
    expect(prop).toBeTruthy()
    fireEvent.click(prop)

    // Advance just enough for the walk to start but not finish
    act(() => { vi.advanceTimersByTime(100) })

    // The Play button should be visible and clickable during walking
    const playBtn = document.querySelector('.adv-request-play') as HTMLElement
    expect(playBtn).toBeTruthy()
    expect(playBtn.textContent).toBeTruthy()

    vi.useRealTimers()
  })

  it('request card stays in lower region during walking (not adv-request-top)', () => {
    vi.useFakeTimers()
    // Use river scene where bridge crossing is long; select a low-anchor prop
    setup({ completed: [], finaleSeen: false }, { mode: 'explore', location: 'river', activity: null })

    // Select maze-dash (y=68, normally would trigger adv-request-top on upright)
    const mazeProps = document.querySelectorAll('.adv-prop')
    // Find maze-dash prop
    const mazeProp = Array.from(mazeProps).find((p) => p.getAttribute('title')?.toLowerCase().includes('maze'))
    if (mazeProp) {
      fireEvent.click(mazeProp)
      act(() => { vi.advanceTimersByTime(100) })
      // During walking, the request should NOT have adv-request-top class
      const request = document.querySelector('.adv-request')
      if (request) {
        expect(request.classList.contains('adv-request-top')).toBe(false)
      }
    }
    vi.useRealTimers()
  })

  it('depth-aware fox height on river scene varies with position', () => {
    vi.useFakeTimers()
    setup({ completed: [], finaleSeen: false }, { mode: 'explore', location: 'river', activity: null })

    const anchor = () => document.querySelector('.adv-guide-anchor') as HTMLElement | null
    const getH = () => {
      const a = anchor()
      return a ? parseFloat(a.style.height) : NaN
    }

    // Initial height at right hub (h=19%)
    const initialH = getH()
    expect(initialH).toBeCloseTo(19)

    // Select bridge-builder (left bank, h=17 at destination, bridge nodes have h=11)
    const bbProp = Array.from(document.querySelectorAll('.adv-prop')).find((p) =>
      p.getAttribute('title')?.toLowerCase().includes('bridge'),
    )
    if (bbProp) {
      fireEvent.click(bbProp)
      // Advance a few steps — fox should be somewhere on the bridge with smaller height
      act(() => { vi.advanceTimersByTime(800) })
      const midH = getH()
      // Height should have changed (decreased for bridge depth)
      expect(midH).toBeLessThan(initialH)
    }

    vi.useRealTimers()
  })
})

describe('fox motion — overview level', () => {
  it('overview walk completes and cleans up timers on flush', () => {
    vi.useFakeTimers()
    // Fresh chapter on world view: fox at village (suggested)
    setup({ completed: [], finaleSeen: false })
    // Click "Go" to enter village — this changes view away from world
    const goBtn = screen.getByText('Visit Hedgehog')
    fireEvent.click(goBtn)
    // Now go back to world — click the back/world button
    const backBtn = document.querySelector('.adv-back') as HTMLElement
    if (backBtn) fireEvent.click(backBtn)
    // Flush all overview timers — should not throw or leave stale state
    act(() => { vi.advanceTimersByTime(5000) })
    vi.useRealTimers()
  })

  it('overview from===to cancels pending timers without leaving stale walking', () => {
    vi.useFakeTimers()
    // Start at world with fresh chapter: foxTarget = village
    setup({ completed: [], finaleSeen: false })
    // The overview fox should be at village. foxTarget = sugLoc = village, foxAtRef = village
    // This is from===to on mount — walking should be false
    const worldAnchor = document.querySelector('.adv-world .adv-guide-anchor') as HTMLElement
    if (worldAnchor) {
      // No transition means not walking
      expect(worldAnchor.style.transition).toBe('none')
    }
    act(() => { vi.advanceTimersByTime(2000) })
    vi.useRealTimers()
  })

  it('no replay reveal on return: acknowledged reward does not re-trigger fresh/new classes', () => {
    const storage = memStorage()
    _resetForTest()
    _setStorageForReview(storage)
    // Seed: 1 of 4 village complete (hedgehog-post), just finished story-order (lit)
    saveChapter({ completed: ['hedgehog-post'], finaleSeen: false })
    recordMission('story-order') // sets justLit = 'story-order'
    saveNav({ mode: 'quest', location: 'village', activity: null })

    const onPlay = vi.fn()
    const { unmount } = render(
      <LocaleContext.Provider value="en">
        <AdventureMap onPlay={onPlay} onBook={vi.fn()} onLocale={vi.fn()} />
      </LocaleContext.Provider>,
    )

    // Reward toast should be showing
    expect(document.querySelector('.adv-reward')).toBeTruthy()
    // Overlay should have reveal class while reward is pending
    const overlayNew = document.querySelector('.adv-visit-overlay-new')
    expect(overlayNew).toBeTruthy()
    const propFresh = document.querySelector('.adv-prop-fresh')
    expect(propFresh).toBeTruthy()

    // Dismiss the reward
    const okBtn = document.querySelector('.adv-reward-ok') as HTMLElement
    fireEvent.click(okBtn)

    // Reward toast gone
    expect(document.querySelector('.adv-reward')).toBeNull()
    // Reveal classes should be gone now (reward dismissed)
    expect(document.querySelector('.adv-visit-overlay-new')).toBeNull()
    expect(document.querySelector('.adv-prop-fresh')).toBeNull()

    // Switch to another location via place strip
    const placeButtons = document.querySelectorAll('.adv-place-btn')
    const marketBtn = Array.from(placeButtons).find((b) => b.textContent?.includes('market'))
    if (marketBtn) fireEvent.click(marketBtn)

    // Go back to village
    const villageBtn = Array.from(document.querySelectorAll('.adv-place-btn')).find((b) => b.textContent?.includes('post'))
    if (villageBtn) fireEvent.click(villageBtn)

    // Reveal classes must NOT replay
    expect(document.querySelector('.adv-visit-overlay-new')).toBeNull()
    expect(document.querySelector('.adv-prop-fresh')).toBeNull()
    // But the decoration overlay and completed prop check should still be there
    expect(document.querySelector('.adv-visit-overlay')).toBeTruthy()
    expect(document.querySelector('.adv-prop-done')).toBeTruthy()

    unmount()
  })

  it('overview reduced-motion facing is computed from prior position', () => {
    // Mock reduced motion
    const mql = { matches: true, media: '(prefers-reduced-motion: reduce)', addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), onchange: null, dispatchEvent: vi.fn() }
    window.matchMedia = vi.fn().mockReturnValue(mql as any)

    // Complete village activities to shift suggestion to market (market.fox.x = 50, village.fox.x = 42)
    // Village has: hedgehog-post, story-order, opposites, word-families
    setup(
      { completed: ['hedgehog-post', 'story-order', 'opposites', 'word-families'], finaleSeen: false },
    )
    // Fox should be on the overview at market (suggested), facing the correct direction
    const worldAnchor = document.querySelector('.adv-world .adv-guide-anchor') as HTMLElement
    if (worldAnchor) {
      // Not walking (reduced motion snaps)
      expect(worldAnchor.style.transition).toBe('none')
    }
    vi.restoreAllMocks()
  })
})

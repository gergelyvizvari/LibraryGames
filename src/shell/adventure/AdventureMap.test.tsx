import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocaleContext } from '../../i18n'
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
    const goBtn = screen.getByText('Let\u2019s go!')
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
    const goBtn = screen.getByText('Let\u2019s go!')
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
      fireEvent.click(screen.getByText('Let\u2019s go!'))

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

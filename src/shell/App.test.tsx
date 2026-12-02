/**
 * App route tests: expedition routing, Back nav save, foreign-route fallback.
 * Heavy components are mocked; GameFrame exposes Back and Done buttons.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  _resetValleyForTest,
  _setStorageForReview,
  loadValleyNav,
  saveValleyNav,
} from './adventure/valley'
import { App } from './App'

// ---- Mock heavy leaf components ----

vi.mock('./adventure/ExplorerValley', () => ({
  ExplorerValley: () => <div data-testid="explorer-valley" />,
}))
vi.mock('./adventure/AdventureMap', () => ({
  AdventureMap: () => <div data-testid="adventure-map" />,
}))
vi.mock('./book/BookHome', () => ({
  BookHome: () => <div data-testid="book-home" />,
}))
vi.mock('./map/WorldMap', () => ({
  WorldMap: () => <div data-testid="world-map" />,
}))
vi.mock('./Home', () => ({
  Home: () => <div data-testid="home" />,
}))
vi.mock('./Stickers', () => ({
  Stickers: () => <div data-testid="stickers" />,
}))
vi.mock('./Privacy', () => ({
  Privacy: () => <div data-testid="privacy" />,
}))
vi.mock('../kit/GameFrame', () => ({
  GameFrame: ({ onHome, onDone, game }: { onHome: () => void; onDone?: () => void; game: { meta: { id: string } } }) => (
    <div data-testid="game-frame" data-game={game?.meta?.id}>
      <button data-testid="back-btn" onClick={onHome}>Back</button>
      {onDone && <button data-testid="done-btn" onClick={onDone}>Done</button>}
    </div>
  ),
}))

// ---- Storage helper ----

function memStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v) },
  }
}

beforeEach(() => {
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
  _resetValleyForTest()
  window.location.hash = ''
})

// ============================================================
// 1. Direct expedition Back saves station+game, navigates /explore
// ============================================================

describe('expedition Back nav', () => {
  it('direct /expedition/puppy-spots Back saves camp station and game', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)

    window.location.hash = '#/expedition/puppy-spots'
    render(<App />)

    // GameFrame must be rendered with the correct game
    const frame = screen.getByTestId('game-frame')
    expect(frame.dataset.game).toBe('puppy-spots')

    // Click Back (onHome callback)
    fireEvent.click(screen.getByTestId('back-btn'))

    // Valley nav must be saved with camp+puppy-spots
    const nav = loadValleyNav()
    expect(nav.station).toBe('camp')
    expect(nav.game).toBe('puppy-spots')

    // Hash must route to /explore
    expect(window.location.hash).toBe('#/explore')
  })

  it('direct /expedition/blind-map Back saves atlas station and game', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)

    window.location.hash = '#/expedition/blind-map'
    render(<App />)

    expect(screen.getByTestId('game-frame').dataset.game).toBe('blind-map')
    fireEvent.click(screen.getByTestId('back-btn'))

    const nav = loadValleyNav()
    expect(nav.station).toBe('atlas')
    expect(nav.game).toBe('blind-map')
    expect(window.location.hash).toBe('#/explore')
  })

  it('pre-existing nav is overwritten on Back with new station+game', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)
    // Seed with a different station
    saveValleyNav({ station: 'lookout', game: 'river-mountain' })

    window.location.hash = '#/expedition/continent-sort'
    render(<App />)

    fireEvent.click(screen.getByTestId('back-btn'))

    const nav = loadValleyNav()
    expect(nav.station).toBe('camp')
    expect(nav.game).toBe('continent-sort')
  })

  it('Done (onDone) also saves station+game and does not navigate away on its own', () => {
    const storage = memStorage()
    _resetValleyForTest()
    _setStorageForReview(storage)

    window.location.hash = '#/expedition/capital-match'
    render(<App />)

    fireEvent.click(screen.getByTestId('done-btn'))

    const nav = loadValleyNav()
    expect(nav.station).toBe('lookout')
    expect(nav.game).toBe('capital-match')
    // onDone does not navigate; hash stays on expedition
    expect(window.location.hash).toBe('#/expedition/capital-match')
  })
})

// ============================================================
// 2. Foreign / unknown expedition routes render ExplorerValley
// ============================================================

describe('foreign and unknown expedition routes', () => {
  it('/expedition/unknown-game renders ExplorerValley', () => {
    window.location.hash = '#/expedition/unknown-game'
    render(<App />)
    expect(screen.getByTestId('explorer-valley')).toBeTruthy()
    expect(screen.queryByTestId('game-frame')).toBeNull()
  })

  it('/expedition/hedgehog-post (forest game, not valley) renders ExplorerValley', () => {
    window.location.hash = '#/expedition/hedgehog-post'
    render(<App />)
    expect(screen.getByTestId('explorer-valley')).toBeTruthy()
    expect(screen.queryByTestId('game-frame')).toBeNull()
  })

  it('/expedition/ (empty id) renders ExplorerValley', () => {
    window.location.hash = '#/expedition/'
    render(<App />)
    expect(screen.getByTestId('explorer-valley')).toBeTruthy()
  })

  it('valid expedition route renders GameFrame, not ExplorerValley', () => {
    window.location.hash = '#/expedition/flag-friends'
    render(<App />)
    expect(screen.getByTestId('game-frame')).toBeTruthy()
    expect(screen.queryByTestId('explorer-valley')).toBeNull()
  })
})

// ============================================================
// 3. /explore renders ExplorerValley
// ============================================================

describe('/explore route', () => {
  it('#/explore renders ExplorerValley', () => {
    window.location.hash = '#/explore'
    render(<App />)
    expect(screen.getByTestId('explorer-valley')).toBeTruthy()
  })
})

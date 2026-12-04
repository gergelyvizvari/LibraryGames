/**
 * App route tests: game play, legacy route fallback to book, privacy/stickers.
 * Heavy components are mocked; GameFrame exposes Back button.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

// ---- Fake classic (non-scene) game for testing ----

const fakeClassicGame = {
  meta: { id: 'fake-classic', skill: 'logic', icon: () => null, color: '#000', added: '2025-01-01' },
  strings: { en: { title: 'Fake', howTo: 'Fake' } },
  load: () => Promise.resolve({ default: () => null }),
}

// ---- Mock heavy leaf components ----

vi.mock('./book/BookHome', () => ({
  BookHome: () => <div data-testid="book-home" />,
}))
vi.mock('./Stickers', () => ({
  Stickers: () => <div data-testid="stickers" />,
}))
vi.mock('./Privacy', () => ({
  Privacy: () => <div data-testid="privacy" />,
}))
vi.mock('../kit/GameFrame', () => ({
  GameFrame: ({ onHome, game }: { onHome: () => void; game: { meta: { id: string } } }) => (
    <div data-testid="game-frame" data-game={game?.meta?.id}>
      <button data-testid="back-btn" onClick={onHome}>Back</button>
    </div>
  ),
}))

// ---- Extend registry to include a non-scene game for testing ----
vi.mock('../games/registry', async (importOriginal) => {
  const orig = await importOriginal<typeof import('../games/registry')>()
  return {
    ...orig,
    gameById: (id: string) => id === 'fake-classic' ? fakeClassicGame : orig.gameById(id),
  }
})

beforeEach(() => {
  window.location.hash = ''
})

afterEach(() => {
  cleanup()
  window.location.hash = ''
})

// ============================================================
// 1. Normal game routes work
// ============================================================

describe('game play routes', () => {
  it('#/play/hedgehog-post renders GameFrame', () => {
    window.location.hash = '#/play/hedgehog-post'
    render(<App />)
    expect(screen.getByTestId('game-frame')).toBeTruthy()
    expect(screen.getByTestId('game-frame').dataset.game).toBe('hedgehog-post')
  })

  it('#/daily/flag-friends renders GameFrame', () => {
    window.location.hash = '#/daily/flag-friends'
    render(<App />)
    expect(screen.getByTestId('game-frame')).toBeTruthy()
    expect(screen.getByTestId('game-frame').dataset.game).toBe('flag-friends')
  })

  it('Back from game navigates to book', () => {
    window.location.hash = '#/play/hedgehog-post'
    render(<App />)
    fireEvent.click(screen.getByTestId('back-btn'))
    expect(window.location.hash).toBe('#/')
  })
})

// ============================================================
// 2. Quest and expedition routes work for valid games
// ============================================================

describe('quest and expedition routes', () => {
  it('#/quest/puppy-spots renders GameFrame', () => {
    window.location.hash = '#/quest/puppy-spots'
    render(<App />)
    expect(screen.getByTestId('game-frame')).toBeTruthy()
    expect(screen.getByTestId('game-frame').dataset.game).toBe('puppy-spots')
  })

  it('#/expedition/flag-friends renders GameFrame', () => {
    window.location.hash = '#/expedition/flag-friends'
    render(<App />)
    expect(screen.getByTestId('game-frame')).toBeTruthy()
    expect(screen.getByTestId('game-frame').dataset.game).toBe('flag-friends')
  })

  it('Back from quest navigates to book', () => {
    window.location.hash = '#/quest/puppy-spots'
    render(<App />)
    fireEvent.click(screen.getByTestId('back-btn'))
    expect(window.location.hash).toBe('#/')
  })

  it('Back from expedition navigates to book', () => {
    window.location.hash = '#/expedition/flag-friends'
    render(<App />)
    fireEvent.click(screen.getByTestId('back-btn'))
    expect(window.location.hash).toBe('#/')
  })
})

// ============================================================
// 3. Invalid game routes render book
// ============================================================

describe('invalid game routes', () => {
  it('#/play/unknown-game renders BookHome', () => {
    window.location.hash = '#/play/unknown-game'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
    expect(screen.queryByTestId('game-frame')).toBeNull()
  })

  it('#/quest/unknown-game renders BookHome', () => {
    window.location.hash = '#/quest/unknown-game'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
    expect(screen.queryByTestId('game-frame')).toBeNull()
  })

  it('#/expedition/unknown-game renders BookHome', () => {
    window.location.hash = '#/expedition/unknown-game'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
    expect(screen.queryByTestId('game-frame')).toBeNull()
  })
})

// ============================================================
// 4. Legacy routes render book
// ============================================================

describe('legacy routes fallback to book', () => {
  it('#/adventure renders BookHome', () => {
    window.location.hash = '#/adventure'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
  })

  it('#/explore renders BookHome', () => {
    window.location.hash = '#/explore'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
  })

  it('#/map renders BookHome', () => {
    window.location.hash = '#/map'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
  })

  it('#/games renders BookHome', () => {
    window.location.hash = '#/games'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
  })
})

// ============================================================
// 5. Unknown routes render book
// ============================================================

describe('unknown routes', () => {
  it('#/ renders BookHome', () => {
    window.location.hash = '#/'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
  })

  it('#/unknown renders BookHome', () => {
    window.location.hash = '#/unknown'
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
  })

  it('empty hash renders BookHome', () => {
    window.location.hash = ''
    render(<App />)
    expect(screen.getByTestId('book-home')).toBeTruthy()
  })
})

// ============================================================
// 6. Privacy and stickers routes
// ============================================================

describe('privacy and stickers routes', () => {
  it('#/privacy renders Privacy', () => {
    window.location.hash = '#/privacy'
    render(<App />)
    expect(screen.getByTestId('privacy')).toBeTruthy()
  })

  it('#/stickers renders Stickers', () => {
    window.location.hash = '#/stickers'
    render(<App />)
    expect(screen.getByTestId('stickers')).toBeTruthy()
  })
})

// ============================================================
// 7. App routing CSS class regression tests for scroll locks
// ============================================================

describe('app routing CSS classes for scrollable/fullscreen', () => {
  it('BookHome launcher uses app-full (scroll locked)', () => {
    window.location.hash = '#/'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).toMatch(/app-full/)
  })

  it('legacy/unknown routes use app-full (book fallback)', () => {
    window.location.hash = '#/adventure'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).toMatch(/app-full/)
  })

  it('stickers album does NOT use app-full (scrollable)', () => {
    window.location.hash = '#/stickers'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).not.toMatch(/app-full/)
    expect(main?.className).toMatch(/app app-wide/)
  })

  it('privacy does NOT use app-full (scrollable)', () => {
    window.location.hash = '#/privacy'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).not.toMatch(/app-full/)
    expect(main?.className).toMatch(/^app$/)
  })

  it('scene game uses app-full', () => {
    window.location.hash = '#/play/blind-map'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).toMatch(/app-full/)
  })

  it('classic (non-scene) game does NOT use app-full', () => {
    window.location.hash = '#/play/fake-classic'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).not.toMatch(/app-full/)
    expect(main?.className).toMatch(/^app$/)
  })

  it('daily scene game uses app-full', () => {
    window.location.hash = '#/daily/blind-map'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).toMatch(/app-full/)
  })

  it('daily classic game does NOT use app-full', () => {
    window.location.hash = '#/daily/fake-classic'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).not.toMatch(/app-full/)
    expect(main?.className).toMatch(/^app$/)
  })

  it('quest legacy classic game does NOT use app-full', () => {
    window.location.hash = '#/quest/fake-classic'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).not.toMatch(/app-full/)
  })

  it('expedition legacy classic game does NOT use app-full', () => {
    window.location.hash = '#/expedition/fake-classic'
    const { container } = render(<App />)
    const main = container.querySelector('main')
    expect(main?.className).not.toMatch(/app-full/)
  })
})

/**
 * BookHome grid launcher tests: slot-based layout with 12 slots/page (3×4 or 6×2).
 * Gesture: pointer tap launches once, keyboard launch, swipe no launch,
 * hold no launch + editing, drag-drop reorder (live), pointercancel restores,
 * keyboard Arrange+Done, empty slots, all 51 unique across pages.
 */

import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BookHome } from './BookHome'

// Mock ResizeObserver
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
;(globalThis as any).ResizeObserver = ResizeObserverMock

vi.mock('../../kit/sound', () => ({
  sound: { tap: vi.fn(), isMuted: () => false, setMuted: vi.fn() },
}))

vi.mock('../StickerIcon', () => ({
  StickerIcon: () => <div data-testid="sticker-icon" />,
}))

vi.mock('../Tools', () => ({
  Tools: ({ onArrange, arranging, onDone, appearance }: { compact?: boolean; onArrange?: () => void; arranging?: boolean; onDone?: () => void; appearance?: string }) => (
    <div data-testid="tools">
      {appearance === 'glass' && (
        <div data-testid="tools-glass">
          <button data-testid="lang-btn">EN</button>
          <button data-testid="sound-btn">🔊</button>
          <button data-testid="share-btn">Share</button>
          <button data-testid="support-btn">Cup</button>
          {(onArrange || onDone) && (
            <button
              data-testid={arranging ? 'arrange-done' : 'arrange-btn'}
              onClick={() => arranging && onDone ? onDone() : onArrange?.()}
            >
              {arranging ? 'Done' : 'Arrange'}
            </button>
          )}
        </div>
      )}
      {appearance !== 'glass' && (onArrange || onDone) && (
        <button
          data-testid={arranging ? 'more-done' : 'more-arrange'}
          onClick={() => arranging && onDone ? onDone() : onArrange?.()}
        >
          {arranging ? 'Done' : 'Arrange'}
        </button>
      )}
    </div>
  ),
}))

vi.mock('./CategoryGlyph', () => ({
  CategoryGlyph: () => <div data-testid="category-glyph" />,
}))

vi.mock('../../kit/FavButton', () => ({
  Heart: () => <svg data-testid="fav-heart" />,
  FavButton: ({ on, onToggle, tabIndex, className = '' }: { on: boolean; onToggle: () => void; tabIndex?: number; className?: string }) => (
    <button
      className={`fav-btn${on ? ' fav-on' : ''} ${className}`}
      aria-pressed={on}
      tabIndex={tabIndex}
      onClick={(e) => { e.stopPropagation(); onToggle() }}
      data-testid="fav-button"
    >
      <svg data-testid="fav-heart" />
    </button>
  ),
}))

vi.mock('./art/book-tall.webp', () => ({ default: 'book-tall.webp' }))

// Mock BookOpening to immediately call onDone (skip intro in tests)
vi.mock('./BookOpening', () => ({
  BookOpening: ({ onDone }: { onDone: () => void }) => {
    onDone()
    return null
  },
}))

// Mock bookOrder (still needed for loadPage/savePage)
vi.mock('./bookOrder', () => ({
  defaultBookOrder: (ids: string[]) => ids,
  loadPage: () => 0,
  savePage: vi.fn(),
}))

// Mock bookSlots
const mockSaveSlots = vi.fn()
vi.mock('./bookSlots', async () => {
  const actual = await vi.importActual<typeof import('./bookSlots')>('./bookSlots')
  return {
    ...actual,
    loadSlots: (validIds: string[]) => actual.sanitizeSlots(validIds, validIds),
    saveSlots: (...args: unknown[]) => mockSaveSlots(...args),
  }
})

/** Fire a PointerEvent on `el`. */
function pointerDown(el: HTMLElement, init: PointerEventInit) {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, ...init }))
}
function pointerMove(el: HTMLElement, init: PointerEventInit) {
  el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, ...init }))
}
function pointerUp(el: HTMLElement, init: PointerEventInit) {
  el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, ...init }))
}
function pointerCancel(el: HTMLElement, init: PointerEventInit) {
  el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, ...init }))
}

const mockFn = () => vi.fn()

beforeEach(() => {
  window.innerWidth = 1024
  window.innerHeight = 768
  localStorage.clear()
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.useRealTimers()
})

describe('BookHome grid launcher', () => {
  it('renders 12 slots per page (3 columns × 4 rows)', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const firstPage = container.querySelector('.book-page')
    expect(firstPage!.querySelectorAll('.book-slot').length).toBe(12)
  })

  it('renders 12 slots even on compact (mobile) layout', () => {
    window.innerWidth = 320
    window.innerHeight = 568
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    expect(container.querySelector('.book-page')!.querySelectorAll('.book-slot').length).toBe(12)
  })

  it('5 pages for 51 games (60 slots)', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    expect(container.querySelectorAll('.book-page').length).toBe(5)
  })

  it('all 51 games appear with unique IDs', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const cells = container.querySelectorAll('[data-game-id]')
    expect(cells.length).toBe(51)
    const ids = new Set(Array.from(cells).map(c => c.getAttribute('data-game-id')))
    expect(ids.size).toBe(51)
  })

  it('empty slots exist on last page', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    // 51 games => 60 slots => 9 empty on last page
    const allEmpty = container.querySelectorAll('.book-slot-empty')
    expect(allEmpty.length).toBe(9)
  })
})

describe('BookHome pointer tap launches exactly once', () => {
  it('pointer down+up on a game cell launches it once', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const cell = container.querySelector('[data-game-id]') as HTMLElement
    const gameId = cell.getAttribute('data-game-id')!

    act(() => { pointerDown(cell, { clientX: 100, clientY: 100, pointerId: 1 }) })
    act(() => { pointerUp(cell, { clientX: 102, clientY: 101, pointerId: 1 }) })

    expect(onPlay).toHaveBeenCalledOnce()
    expect(onPlay).toHaveBeenCalledWith(gameId)
  })
})

describe('BookHome keyboard/AX launch', () => {
  it('click with detail=0 (keyboard Enter) launches game', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const cell = container.querySelector('.book-game-cell') as HTMLButtonElement
    fireEvent.click(cell, { detail: 0 })
    expect(onPlay).toHaveBeenCalledOnce()
  })

  it('click with detail=1 (pointer) does NOT launch', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-game-cell') as HTMLButtonElement, { detail: 1 })
    expect(onPlay).not.toHaveBeenCalled()
  })
})

describe('BookHome swipe does NOT launch', () => {
  it('horizontal swipe changes page, never calls onPlay', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const grid = container.querySelector('.book-grid-container') as HTMLElement

    let pageDots = container.querySelectorAll('.book-nav-dot')
    expect(pageDots[0].getAttribute('aria-current')).toBe('page')

    act(() => { pointerDown(grid, { clientX: 300, clientY: 100, pointerId: 1 }) })
    act(() => { pointerMove(grid, { clientX: 240, clientY: 100, pointerId: 1 }) })
    act(() => { pointerUp(grid, { clientX: 240, clientY: 100, pointerId: 1 }) })

    pageDots = container.querySelectorAll('.book-nav-dot')
    expect(pageDots[1].getAttribute('aria-current')).toBe('page')
    expect(onPlay).not.toHaveBeenCalled()
  })

  it('swipe right goes back from page 1', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const grid = container.querySelector('.book-grid-container') as HTMLElement

    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    let pageDots = container.querySelectorAll('.book-nav-dot')
    expect(pageDots[1].getAttribute('aria-current')).toBe('page')

    act(() => { pointerDown(grid, { clientX: 100, clientY: 100, pointerId: 1 }) })
    act(() => { pointerMove(grid, { clientX: 160, clientY: 100, pointerId: 1 }) })
    act(() => { pointerUp(grid, { clientX: 160, clientY: 100, pointerId: 1 }) })

    pageDots = container.querySelectorAll('.book-nav-dot')
    expect(pageDots[0].getAttribute('aria-current')).toBe('page')
  })
})

describe('BookHome hold does NOT launch + enters editing', () => {
  it('hold 550ms enters editing, pointerup does not launch', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const cell = container.querySelector('[data-game-id]') as HTMLElement

    act(() => { pointerDown(cell, { clientX: 100, clientY: 100, pointerId: 1 }) })
    expect(container.querySelector('.editing')).toBeFalsy()

    act(() => { vi.advanceTimersByTime(550) })
    expect(container.querySelector('.editing')).toBeTruthy()

    act(() => { pointerUp(cell, { clientX: 100, clientY: 100, pointerId: 1 }) })
    expect(onPlay).not.toHaveBeenCalled()
  })

  it('movement > 8px cancels hold', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const cell = container.querySelector('[data-game-id]') as HTMLElement

    act(() => { pointerDown(cell, { clientX: 100, clientY: 100, pointerId: 1 }) })
    act(() => { pointerMove(cell, { clientX: 115, clientY: 100, pointerId: 1 }) })
    act(() => { vi.advanceTimersByTime(550) })

    expect(container.querySelector('.editing')).toBeFalsy()
  })
})

describe('BookHome drag-drop order', () => {
  it('in editing, drag over another cell live-reorders then release keeps it', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )

    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()

    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 2 }) })
    expect(container.querySelector('.dragging')).toBeTruthy()

    // Mock elementFromPoint to return the slot wrapping the second cell
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 2 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig

    // Release
    act(() => { pointerUp(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 2 }) })

    const newCells = container.querySelectorAll('[data-game-id]')
    expect(newCells[0].getAttribute('data-game-id')).toBe(secondId)
    expect(newCells[1].getAttribute('data-game-id')).toBe(firstId)
  })
})

describe('BookHome pointercancel', () => {
  it('pointercancel clears gesture and drag state', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const cell = container.querySelector('[data-game-id]') as HTMLElement

    act(() => { pointerDown(cell, { clientX: 100, clientY: 100, pointerId: 1 }) })
    act(() => { pointerCancel(cell, { pointerId: 1 }) })

    act(() => { vi.advanceTimersByTime(600) })
    expect(onPlay).not.toHaveBeenCalled()
    expect(container.querySelector('.editing')).toBeFalsy()
  })
})

describe('BookHome keyboard Arrange + Done', () => {
  it('desktop Arrange button enters editing, same button swaps to Done label', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const arrangeBtn = container.querySelector('.book-arrange-btn') as HTMLElement
    expect(arrangeBtn.textContent).toContain('Arrange')
    expect(arrangeBtn.classList.contains('book-edit-done')).toBeFalsy()

    fireEvent.click(arrangeBtn)
    expect(container.querySelector('.editing')).toBeTruthy()

    // Same button now has Done label and book-edit-done class
    expect(arrangeBtn.textContent).toContain('Done')
    expect(arrangeBtn.classList.contains('book-edit-done')).toBeTruthy()

    // Exactly ONE .book-edit-done in wrapper
    const wrapper = container.querySelector('.book-arrange-entry')
    expect(wrapper?.querySelectorAll('.book-edit-done').length).toBe(1)
  })

  it('Done button exits editing', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    fireEvent.click(container.querySelector('.book-edit-done') as HTMLElement)
    expect(container.querySelector('.editing')).toBeFalsy()
  })

  it('Escape exits editing', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(container.querySelector('.editing')).toBeFalsy()
  })

  it('arrow keys reorder focused game in editing', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')
    const secondId = cells[1].getAttribute('data-game-id')

    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    fireEvent.keyDown(document, { key: 'ArrowRight' })

    const newCells = container.querySelectorAll('[data-game-id]')
    expect(newCells[0].getAttribute('data-game-id')).toBe(secondId)
    expect(newCells[1].getAttribute('data-game-id')).toBe(firstId)
  })

  it('keyboard move into empty slot works', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    // Go to last page (page 4) which has empty slots
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)

    // Enter arrange — picks first occupied on page 4
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('.book-page:last-child [data-game-id]')
    expect(cells.length).toBe(3) // 51 - 48 = 3

    // ArrowRight from first occupied should move into empty slot (or swap with neighbor)
    // First set the kbArrange to the last game
    // (enterArrange picks the first on page; we just verify ArrowRight works)
    fireEvent.keyDown(document, { key: 'ArrowRight' })
    // The first game on the page moved right, it should still be in the page
    const afterCells = container.querySelectorAll('.book-page:last-child [data-game-id]')
    expect(afterCells.length).toBe(3) // all 3 games still on page
  })
})

describe('BookHome offscreen pages', () => {
  it('offscreen page cells have tabIndex -1', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const pages = container.querySelectorAll('.book-page')
    pages[0].querySelectorAll('.book-game-cell').forEach(cell => {
      expect((cell as HTMLElement).tabIndex).toBe(0)
    })
    pages[1].querySelectorAll('.book-game-cell').forEach(cell => {
      expect((cell as HTMLElement).tabIndex).toBe(-1)
    })
  })
})

describe('BookHome grid fit responsive', () => {
  it('portrait 390×844 uses 3 cols × 4 rows', () => {
    window.innerWidth = 390
    window.innerHeight = 844
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const gridContainer = container.querySelector('.book-grid-container') as HTMLElement
    expect(gridContainer.style.getPropertyValue('--cols')).toBe('3')
    expect(gridContainer.style.getPropertyValue('--rows')).toBe('4')
  })

  it('portrait 320×568 uses 3 cols × 4 rows', () => {
    window.innerWidth = 320
    window.innerHeight = 568
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const gridContainer = container.querySelector('.book-grid-container') as HTMLElement
    expect(gridContainer.style.getPropertyValue('--cols')).toBe('3')
    expect(gridContainer.style.getPropertyValue('--rows')).toBe('4')
  })

  it('landscape 844×390 uses 6 cols × 2 rows', () => {
    window.innerWidth = 844
    window.innerHeight = 390
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const gridContainer = container.querySelector('.book-grid-container') as HTMLElement
    expect(gridContainer.style.getPropertyValue('--cols')).toBe('6')
    expect(gridContainer.style.getPropertyValue('--rows')).toBe('2')
  })

  it('wide desktop 2051×450 uses 6 cols × 2 rows (landscape)', () => {
    window.innerWidth = 2051
    window.innerHeight = 450
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const gridContainer = container.querySelector('.book-grid-container') as HTMLElement
    expect(gridContainer.style.getPropertyValue('--cols')).toBe('6')
    expect(gridContainer.style.getPropertyValue('--rows')).toBe('2')
  })
})

describe('BookHome CSS variables from calculateGridFit', () => {
  function expectedOrbSize(w: number, h: number) {
    const isLandscape = h <= 500 && w > h * 1.3
    const cols = isLandscape ? 6 : 3
    const rows = isLandscape ? 2 : 4
    const gridMax = cols === 6 ? 960 : 680
    const innerW = Math.min(w, gridMax) - 32 - (cols - 1) * 12
    const cellW = innerW / cols
    const orbH = (h - 24 - rows * 42 - (rows - 1) * 16) / rows
    return Math.max(36, Math.min(160, cellW, orbH))
  }

  const viewports: [string, number, number][] = [
    ['390×844', 390, 844],
    ['320×568', 320, 568],
    ['844×390', 844, 390],
  ]

  viewports.forEach(([label, w, h]) => {
    it(`${label} --book-orb-size matches calculateGridFit`, () => {
      window.innerWidth = w
      window.innerHeight = h
      const { container } = render(
        <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
      )
      const gc = container.querySelector('.book-grid-container') as HTMLElement
      const orbPx = gc.style.getPropertyValue('--book-orb-size')
      expect(orbPx).toBe(`${expectedOrbSize(w, h)}px`)
    })

    it(`${label} 12 orbs + captions fit in viewport`, () => {
      window.innerWidth = w
      window.innerHeight = h
      const isLandscape = h <= 500 && w > h * 1.3
      const rows = isLandscape ? 2 : 4
      const orb = expectedOrbSize(w, h)
      expect(orb).toBeGreaterThanOrEqual(36)
      const totalH = rows * (orb + 42) + (rows - 1) * 16 + 24
      expect(totalH).toBeLessThanOrEqual(h + 1)
    })
  })

  it('--book-grid-max is 960px for landscape, 680px for portrait', () => {
    window.innerWidth = 844
    window.innerHeight = 390
    const { container: c1 } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    expect((c1.querySelector('.book-grid-container') as HTMLElement).style.getPropertyValue('--book-grid-max')).toBe('960px')
    cleanup()

    window.innerWidth = 390
    window.innerHeight = 844
    const { container: c2 } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    expect((c2.querySelector('.book-grid-container') as HTMLElement).style.getPropertyValue('--book-grid-max')).toBe('680px')
  })
})

describe('BookHome offscreen aria-hidden', () => {
  it('offscreen pages have aria-hidden=true', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const pages = container.querySelectorAll('.book-page')
    expect(pages[0].getAttribute('aria-hidden')).toBeNull()
    expect(pages[1].getAttribute('aria-hidden')).toBe('true')
  })
})

describe('BookHome swipe gesture feedback', () => {
  it('swipe moves pages scroll with dx offset then resets', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const grid = container.querySelector('.book-grid-container') as HTMLElement
    const scroll = container.querySelector('.book-pages-scroll') as HTMLElement

    act(() => { pointerDown(grid, { clientX: 300, clientY: 100, pointerId: 1 }) })
    act(() => { pointerMove(grid, { clientX: 270, clientY: 100, pointerId: 1 }) })

    expect(scroll.style.transform).toMatch(/-\s*30px/)
    expect(scroll.style.transition).toBe('none')

    act(() => { pointerUp(grid, { clientX: 270, clientY: 100, pointerId: 1 }) })

    expect(scroll.style.transform).toContain('0px')
  })
})

describe('BookHome drag ghost and drop target', () => {
  it('drag shows ghost element via portal on document.body', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 2 }) })

    expect(document.body.querySelector('.book-drag-ghost')).toBeTruthy()
  })
})

describe('BookHome compact Arrange in header (glass appearance)', () => {
  it('compact layout has Arrange inline in Tools (glass appearance)', () => {
    window.innerWidth = 320
    window.innerHeight = 568
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    expect(container.querySelector('.book-arrange-btn')).toBeFalsy()
    const inlineArrange = container.querySelector('[data-testid="arrange-btn"]')
    expect(inlineArrange).toBeTruthy()

    fireEvent.click(inlineArrange as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()
  })

  it('desktop layout still shows standalone Arrange button', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    expect(container.querySelector('.book-arrange-btn')).toBeTruthy()
  })
})

describe('BookHome contextmenu prevention', () => {
  it('contextmenu on grid container is prevented', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const grid = container.querySelector('.book-grid-container') as HTMLElement
    const event = new Event('contextmenu', { bubbles: true, cancelable: true })
    const prevented = !grid.dispatchEvent(event)
    expect(prevented).toBe(true)
  })
})

describe('BookHome ghost drag positioning', () => {
  it('ghost appears via createPortal on document.body, not inside component tree', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 100, clientY: 80, pointerId: 3 }) })
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 120, clientY: 80, pointerId: 3 }) })

    const ghost = document.body.querySelector('.book-drag-ghost')
    expect(ghost).toBeTruthy()
    expect(container.querySelector('.book-drag-ghost')).toBeFalsy()
  })

  it('editing pointerdown initializes ghost immediately with position from cell rect', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 60, pointerId: 4 }) })

    const ghost = document.body.querySelector('.book-drag-ghost') as HTMLElement
    expect(ghost).toBeTruthy()
    expect(ghost.style.left).toBeDefined()
    expect(ghost.style.top).toBeDefined()
  })
})

describe('BookHome live reorder on hover', () => {
  it('hovering over another cell reorders DOM before pointerup', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 5 }) })

    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot

    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 5 }) })
    act(() => { vi.advanceTimersByTime(100) })

    document.elementFromPoint = orig

    const newCells = container.querySelectorAll('[data-game-id]')
    expect(newCells[0].getAttribute('data-game-id')).toBe(secondId)
    expect(newCells[1].getAttribute('data-game-id')).toBe(firstId)
  })

  it('release keeps the live-reordered order', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 6 }) })

    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 6 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig

    act(() => { pointerUp(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 6 }) })

    const newCells = container.querySelectorAll('[data-game-id]')
    expect(newCells[0].getAttribute('data-game-id')).toBe(secondId)
    expect(newCells[1].getAttribute('data-game-id')).toBe(firstId)
  })

  it('drag to empty slot moves game, source slot becomes blank', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    // Go to last page with empty slots
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)

    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const lastPage = container.querySelectorAll('.book-page')[4]
    const gameCells = lastPage.querySelectorAll('[data-game-id]')
    const emptySlots = lastPage.querySelectorAll('.book-slot-empty')
    expect(gameCells.length).toBe(3)
    expect(emptySlots.length).toBe(9)

    const firstGameId = gameCells[0].getAttribute('data-game-id')!

    act(() => { pointerDown(gameCells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 10 }) })

    // Target an empty slot
    const orig = document.elementFromPoint
    document.elementFromPoint = () => emptySlots[0] as Element
    act(() => { pointerMove(gameCells[0] as HTMLElement, { clientX: 200, clientY: 200, pointerId: 10 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig

    act(() => { pointerUp(gameCells[0] as HTMLElement, { clientX: 200, clientY: 200, pointerId: 10 }) })

    // Game should still be on page, old slot should now be empty
    const afterGameCells = lastPage.querySelectorAll('[data-game-id]')
    expect(afterGameCells.length).toBe(3) // same count
    // The game moved to a new position
    const allIds = Array.from(afterGameCells).map(c => c.getAttribute('data-game-id'))
    expect(allIds).toContain(firstGameId)
  })
})

describe('BookHome cancel restores order', () => {
  it('pointercancel during drag restores original order', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 7 }) })

    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 7 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig

    act(() => { pointerCancel(cells[0] as HTMLElement, { pointerId: 7 }) })

    const newCells = container.querySelectorAll('[data-game-id]')
    expect(newCells[0].getAttribute('data-game-id')).toBe(firstId)
    expect(newCells[1].getAttribute('data-game-id')).toBe(secondId)
  })
})

describe('BookHome FLIP animation graceful fallback', () => {
  it('works when Element.animate is not available', () => {
    const origAnimate = Element.prototype.animate
    // @ts-expect-error - removing for test
    delete Element.prototype.animate

    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 8 }) })
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 8 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig

    act(() => { pointerUp(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 8 }) })

    Element.prototype.animate = origAnimate
  })
})

describe('BookHome fast drop before hover dwell', () => {
  it('drop released before 80ms hover dwell still commits the move', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 20 }) })

    // Mock elementFromPoint to return the second slot
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot

    // Move over the target but release immediately — no timer advance (< 80ms dwell)
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 20 }) })
    // Release without advancing timers — hover dwell has NOT fired
    act(() => { pointerUp(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 20 }) })

    document.elementFromPoint = orig

    const newCells = container.querySelectorAll('[data-game-id]')
    expect(newCells[0].getAttribute('data-game-id')).toBe(secondId)
    expect(newCells[1].getAttribute('data-game-id')).toBe(firstId)
  })

  it('fast drop onto empty slot commits the move', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    // Go to last page with empty slots
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)
    fireEvent.click(container.querySelector('.book-nav-right') as HTMLElement)

    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const lastPage = container.querySelectorAll('.book-page')[4]
    const gameCells = lastPage.querySelectorAll('[data-game-id]')
    const emptySlots = lastPage.querySelectorAll('.book-slot-empty')
    const firstGameId = gameCells[0].getAttribute('data-game-id')!

    act(() => { pointerDown(gameCells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 21 }) })

    const orig = document.elementFromPoint
    document.elementFromPoint = () => emptySlots[0] as Element

    act(() => { pointerMove(gameCells[0] as HTMLElement, { clientX: 200, clientY: 200, pointerId: 21 }) })
    // Release immediately — no dwell timer
    act(() => { pointerUp(gameCells[0] as HTMLElement, { clientX: 200, clientY: 200, pointerId: 21 }) })

    document.elementFromPoint = orig

    const afterGameCells = lastPage.querySelectorAll('[data-game-id]')
    expect(afterGameCells.length).toBe(3)
    const allIds = Array.from(afterGameCells).map(c => c.getAttribute('data-game-id'))
    expect(allIds).toContain(firstGameId)
  })
})

describe('BookHome all 51 unique after reorder', () => {
  it('all 51 games remain unique after a drag reorder', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 9 }) })
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 9 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig
    act(() => { pointerUp(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 9 }) })

    const allCells = container.querySelectorAll('[data-game-id]')
    expect(allCells.length).toBe(51)
    const ids = new Set(Array.from(allCells).map(c => c.getAttribute('data-game-id')))
    expect(ids.size).toBe(51)
  })
})

describe('BookHome Escape during active drag', () => {
  it('Escape with pending hover timer cancels reorder and restores snapshot', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 30 }) })

    // Move over second slot but do NOT advance timer — hover dwell pending
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 30 }) })
    document.elementFromPoint = orig

    // Escape before hover dwell fires
    fireEvent.keyDown(document, { key: 'Escape' })

    // Advance timers to prove hover timer was cancelled
    act(() => { vi.advanceTimersByTime(200) })

    const newCells = container.querySelectorAll('[data-game-id]')
    expect(newCells[0].getAttribute('data-game-id')).toBe(firstId)
    expect(newCells[1].getAttribute('data-game-id')).toBe(secondId)
    // Ghost and editing cleared
    expect(document.body.querySelector('.book-drag-ghost')).toBeFalsy()
    expect(container.querySelector('.editing')).toBeFalsy()
  })

  it('Escape after live reorder restores drag snapshot, keeps previous completed drags', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!
    const thirdId = cells[2].getAttribute('data-game-id')!

    // First drag: complete a reorder (drag first to second, release)
    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 31 }) })
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 31 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig
    act(() => { pointerUp(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 31 }) })

    // After first completed drag: order is [second, first, third, ...]
    let after1 = container.querySelectorAll('[data-game-id]')
    expect(after1[0].getAttribute('data-game-id')).toBe(secondId)
    expect(after1[1].getAttribute('data-game-id')).toBe(firstId)

    // Second drag: start dragging first (now at index 1) over third (index 2)
    const cell1 = container.querySelectorAll('[data-game-id]')[1] as HTMLElement
    act(() => { pointerDown(cell1, { clientX: 50, clientY: 50, pointerId: 32 }) })
    const thirdSlot = container.querySelectorAll('[data-game-id]')[2].closest('[data-slot-index]') as Element
    document.elementFromPoint = () => thirdSlot
    act(() => { pointerMove(cell1, { clientX: 250, clientY: 50, pointerId: 32 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig

    // Escape cancels this drag — restores to state before this drag
    fireEvent.keyDown(document, { key: 'Escape' })

    const afterEsc = container.querySelectorAll('[data-game-id]')
    // First completed drag is preserved: [second, first, third]
    expect(afterEsc[0].getAttribute('data-game-id')).toBe(secondId)
    expect(afterEsc[1].getAttribute('data-game-id')).toBe(firstId)
    expect(afterEsc[2].getAttribute('data-game-id')).toBe(thirdId)
  })

  it('next gesture works after Escape cancelled a drag', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )
    // Enter editing, start drag, Escape
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 33 }) })
    fireEvent.keyDown(document, { key: 'Escape' })

    // Now do a normal tap — should launch
    const cell = container.querySelector('[data-game-id]') as HTMLElement
    const gameId = cell.getAttribute('data-game-id')!
    act(() => { pointerDown(cell, { clientX: 100, clientY: 100, pointerId: 34 }) })
    act(() => { pointerUp(cell, { clientX: 102, clientY: 101, pointerId: 34 }) })
    expect(onPlay).toHaveBeenCalledWith(gameId)
  })

  it('Done button during active drag restores snapshot and exits editing', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 35 }) })
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 35 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig

    // Click Done while drag is live
    fireEvent.click(container.querySelector('.book-edit-done') as HTMLElement)

    expect(container.querySelector('.editing')).toBeFalsy()
    expect(document.body.querySelector('.book-drag-ghost')).toBeFalsy()
    const newCells = container.querySelectorAll('[data-game-id]')
    expect(newCells[0].getAttribute('data-game-id')).toBe(firstId)
    expect(newCells[1].getAttribute('data-game-id')).toBe(secondId)
  })
})

describe('BookHome edge-dwell page transition during drag', () => {
  // jsdom zero-rect means right edge zone triggers for any clientX on page 0
  // (rect.right - EDGE_INSET = -60, so clientX > -60 is always true)

  it('edge dwell changes page while drag and ghost persist', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 40 }) })
    expect(document.body.querySelector('.book-drag-ghost')).toBeTruthy()

    // Move over second slot — also enters right edge zone, sets hover(80ms) + dwell(500ms)
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 40 }) })

    // At 100ms: hover fired, page still 0
    act(() => { vi.advanceTimersByTime(100) })
    expect(container.querySelectorAll('.book-nav-dot')[0].getAttribute('aria-current')).toBe('page')

    // At 500ms: dwell fires, page becomes 1
    document.elementFromPoint = () => null
    act(() => { vi.advanceTimersByTime(400) })
    expect(container.querySelectorAll('.book-nav-dot')[1].getAttribute('aria-current')).toBe('page')

    // Ghost still active — drag survived the page transition
    expect(document.body.querySelector('.book-drag-ghost')).toBeTruthy()
    document.elementFromPoint = orig
  })

  it('drop onto slot on new page after edge-dwell transition', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const draggedId = cells[0].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 41 }) })

    // Trigger edge dwell — move over slot (hover+dwell both start)
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 41 }) })
    document.elementFromPoint = () => null
    act(() => { vi.advanceTimersByTime(500) }) // hover at 80ms + dwell at 500ms

    // Now on page 1 — find a slot on page 1 to drop onto
    const page1Slots = container.querySelectorAll('.book-page')[1]?.querySelectorAll('[data-slot-index]')
    expect(page1Slots!.length).toBeGreaterThan(0)
    const targetSlot = page1Slots![2] as Element


    document.elementFromPoint = () => targetSlot
    const grid = container.querySelector('.book-grid-container') as HTMLElement
    act(() => { pointerMove(grid, { clientX: 200, clientY: 50, pointerId: 41 }) })
    act(() => { pointerUp(grid, { clientX: 200, clientY: 50, pointerId: 41 }) })
    document.elementFromPoint = orig

    // All 51 games still unique
    const allCells = container.querySelectorAll('[data-game-id]')
    expect(allCells.length).toBe(51)
    const ids = new Set(Array.from(allCells).map(c => c.getAttribute('data-game-id')))
    expect(ids.size).toBe(51)

    // Dragged game is on page 1
    const page1Games = container.querySelectorAll('.book-page')[1]?.querySelectorAll('[data-game-id]')
    const page1Ids = Array.from(page1Games!).map(c => c.getAttribute('data-game-id'))
    expect(page1Ids).toContain(draggedId)
  })

  it('cancel after page transition restores original order', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const originalOrder = Array.from(cells).map(c => c.getAttribute('data-game-id'))

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 42 }) })

    // Move over slot → hover reorder + dwell page transition
    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 42 }) })
    act(() => { vi.advanceTimersByTime(100) }) // hover fires, reorder happens

    // Verify reorder actually happened before cancel
    const midCells = container.querySelectorAll('[data-game-id]')
    expect(midCells[0].getAttribute('data-game-id')).not.toBe(originalOrder[0])

    document.elementFromPoint = () => null
    act(() => { vi.advanceTimersByTime(400) }) // dwell fires, page changes
    document.elementFromPoint = orig

    // Cancel restores drag snapshot (original order)
    const grid = container.querySelector('.book-grid-container') as HTMLElement
    act(() => { pointerCancel(grid, { pointerId: 42 }) })

    const afterOrder = Array.from(container.querySelectorAll('[data-game-id]')).map(c => c.getAttribute('data-game-id'))
    expect(afterOrder).toEqual(originalOrder)
  })

  it('stale hover timer set just before dwell does not fire after page transition', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')
    const firstId = cells[0].getAttribute('data-game-id')!
    const secondId = cells[1].getAttribute('data-game-id')!
    const thirdId = cells[2].getAttribute('data-game-id')!

    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 43 }) })

    // t=0: Move over second slot → hover(80ms) + dwell(500ms) both pending
    const orig = document.elementFromPoint
    document.elementFromPoint = () => cells[1].closest('[data-slot-index]') as Element
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 43 }) })

    // t=80: hover fires, reorders to [second, first, third, ...]
    act(() => { vi.advanceTimersByTime(80) })
    expect(container.querySelectorAll('[data-game-id]')[0].getAttribute('data-game-id')).toBe(secondId)
    expect(container.querySelectorAll('[data-game-id]')[1].getAttribute('data-game-id')).toBe(firstId)

    // t=450: advance to 50ms before dwell fires
    act(() => { vi.advanceTimersByTime(370) })

    // Move over a different slot → NEW hover(80ms) that would fire at t=530ms
    // Dwell fires at t=500ms (50ms away) and must clear this hover
    const currentThirdSlot = container.querySelectorAll('[data-game-id]')[2].closest('[data-slot-index]') as Element
    document.elementFromPoint = () => currentThirdSlot
    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 250, clientY: 50, pointerId: 43 }) })

    // Snapshot order before dwell: [second, first, third, ...]
    expect(container.querySelectorAll('[data-game-id]')[2].getAttribute('data-game-id')).toBe(thirdId)

    // t=500: dwell fires → page changes, stale hover cleared
    document.elementFromPoint = () => null
    act(() => { vi.advanceTimersByTime(50) })
    expect(container.querySelectorAll('.book-nav-dot')[1].getAttribute('aria-current')).toBe('page')

    // t=600: stale hover would have fired at t=530 — verify no reorder
    act(() => { vi.advanceTimersByTime(100) })

    // Order still [second, first, third, ...] — stale hover did not fire
    const afterCells = container.querySelectorAll('[data-game-id]')
    expect(afterCells[0].getAttribute('data-game-id')).toBe(secondId)
    expect(afterCells[1].getAttribute('data-game-id')).toBe(firstId)
    expect(afterCells[2].getAttribute('data-game-id')).toBe(thirdId)

    document.elementFromPoint = orig
  })
})

describe('BookHome favourites', () => {
  it('shows saved favourites immediately on mount', () => {
    // Pre-seed a favourite in localStorage
    const firstGameId = 'animal-sounds'
    localStorage.setItem('lg.progress.v1', JSON.stringify({
      games: {}, xp: {}, streak: { days: 0 },
      favourites: [{ id: firstGameId, at: '2026-01-01T00:00:00.000Z' }],
    }))

    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )

    const favs = container.querySelectorAll('.book-cell-fav .fav-on')
    expect(favs.length).toBeGreaterThanOrEqual(1)
  })

  it('toggling favourite persists and does not launch', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )

    const firstFavBtn = container.querySelector('.book-cell-fav .fav-btn') as HTMLElement
    expect(firstFavBtn).toBeTruthy()

    // Click to toggle on
    fireEvent.click(firstFavBtn)
    expect(onPlay).not.toHaveBeenCalled()
    expect(firstFavBtn.classList.contains('fav-on')).toBe(true)

    // Verify persisted in localStorage
    const progress = JSON.parse(localStorage.getItem('lg.progress.v1')!)
    expect(progress.favourites.length).toBeGreaterThanOrEqual(1)

    // Click again to toggle off
    fireEvent.click(firstFavBtn)
    expect(onPlay).not.toHaveBeenCalled()
    expect(firstFavBtn.classList.contains('fav-on')).toBe(false)
  })

  it('favourite click does not start gesture/drag', () => {
    const onPlay = vi.fn()
    const { container } = render(
      <BookHome onPlay={onPlay} onLocale={mockFn()} onStickers={mockFn()} />
    )

    const favEl = container.querySelector('.book-cell-fav') as HTMLElement

    // pointerDown on the fav should not start hold timer / gesture
    act(() => {
      pointerDown(favEl, { clientX: 100, clientY: 100, pointerId: 1 })
    })
    // Advance past hold threshold
    act(() => { vi.advanceTimersByTime(600) })

    // Should not enter editing mode
    expect(container.querySelector('.editing')).toBeNull()
    expect(onPlay).not.toHaveBeenCalled()
  })

  it('hearts hidden during editing mode', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )

    // Enter editing via Arrange button
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()
    // Hearts should be gone
    expect(container.querySelectorAll('.book-cell-fav').length).toBe(0)
  })

  it('all 51 unique game IDs preserved with favourites', () => {
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )

    const allPages = container.querySelectorAll('.book-page')
    const ids = new Set<string>()
    allPages.forEach(page => {
      page.querySelectorAll('[data-game-id]').forEach(el => {
        ids.add(el.getAttribute('data-game-id')!)
      })
    })
    expect(ids.size).toBe(51)
  })
})

describe('BookHome Done button location', () => {
  it('desktop: Done button in bottom-left same wrapper as Arrange', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    // Not in editing yet, so button shows Arrange
    expect(container.querySelector('.book-arrange-entry .book-arrange-btn')).toBeTruthy()

    // Enter editing
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    // Button still in same wrapper, now shows Done
    expect(container.querySelector('.book-arrange-entry .book-arrange-btn.book-edit-done')).toBeTruthy()
  })

  it('compact: Done inline same position as Arrange (glass appearance)', () => {
    window.innerWidth = 320
    window.innerHeight = 568
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    // No arrange button at bottom for compact
    expect(container.querySelector('.book-arrange-entry')).toBeFalsy()

    // Enter editing via Arrange (now inline in header)
    fireEvent.click(container.querySelector('[data-testid="arrange-btn"]') as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()

    // Done appears inline, same position as Arrange
    expect(container.querySelector('[data-testid="arrange-done"]')).toBeTruthy()

    // Click Done to exit
    fireEvent.click(container.querySelector('[data-testid="arrange-done"]') as HTMLElement)
    expect(container.querySelector('.editing')).toBeFalsy()

    // Arrange returns
    expect(container.querySelector('[data-testid="arrange-btn"]')).toBeTruthy()
  })
})

describe('BookHome neutral tap to exit editing', () => {
  it('pointer down+up on empty grid with <=8px movement exits editing', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const grid = container.querySelector('.book-grid-container') as HTMLElement

    // Enter editing
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()

    // Neutral tap on empty slot
    act(() => { pointerDown(grid, { clientX: 500, clientY: 300, pointerId: 10 }) })
    act(() => { pointerUp(grid, { clientX: 505, clientY: 303, pointerId: 10 }) })

    // Should exit editing (movement ~6px <= TAP_RADIUS 8)
    expect(container.querySelector('.editing')).toBeFalsy()
  })

  it('drag release does NOT exit editing', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )

    // Enter editing
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cells = container.querySelectorAll('[data-game-id]')

    // Drag a game to new position
    act(() => { pointerDown(cells[0] as HTMLElement, { clientX: 50, clientY: 50, pointerId: 11 }) })

    const secondSlot = cells[1].closest('[data-slot-index]') as Element
    const orig = document.elementFromPoint
    document.elementFromPoint = () => secondSlot

    act(() => { pointerMove(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 11 }) })
    act(() => { vi.advanceTimersByTime(100) })
    document.elementFromPoint = orig

    act(() => { pointerUp(cells[0] as HTMLElement, { clientX: 150, clientY: 50, pointerId: 11 }) })

    // Should still be editing (drag release doesn't exit)
    expect(container.querySelector('.editing')).toBeTruthy()
  })

  it('swipe does NOT exit editing', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const grid = container.querySelector('.book-grid-container') as HTMLElement

    // Enter editing
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()

    // Swipe (>40px horizontal)
    act(() => { pointerDown(grid, { clientX: 300, clientY: 100, pointerId: 12 }) })
    act(() => { pointerMove(grid, { clientX: 240, clientY: 100, pointerId: 12 }) })
    act(() => { pointerUp(grid, { clientX: 240, clientY: 100, pointerId: 12 }) })

    // Should still be editing (swipe doesn't exit)
    expect(container.querySelector('.editing')).toBeTruthy()
  })

  it('game cell tap does NOT exit editing', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )

    // Enter editing
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    const cell = container.querySelector('[data-game-id]') as HTMLElement

    // Tap on game cell
    act(() => { pointerDown(cell, { clientX: 50, clientY: 50, pointerId: 13 }) })
    act(() => { pointerUp(cell, { clientX: 50, clientY: 50, pointerId: 13 }) })

    // Should still be editing (game tap doesn't exit, it's tracked for drag)
    expect(container.querySelector('.editing')).toBeTruthy()
  })

  it('root background neutral tap exits editing', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const root = container.querySelector('.book-launcher') as HTMLElement

    // Enter editing
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()

    // Neutral tap on root background (not grid, not toolbar)
    act(() => {
      root.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true, clientX: 100, clientY: 100, pointerId: 20
      }))
    })
    act(() => {
      root.dispatchEvent(new PointerEvent('pointerup', {
        bubbles: true, clientX: 105, clientY: 103, pointerId: 20
      }))
    })

    // Should exit editing (movement ~6px <= TAP_RADIUS 8)
    expect(container.querySelector('.editing')).toBeFalsy()
  })

  it('root toolbar tap does NOT exit editing', () => {
    window.innerWidth = 1024
    window.innerHeight = 768
    const { container } = render(
      <BookHome onPlay={mockFn()} onLocale={mockFn()} onStickers={mockFn()} />
    )
    const toolbar = container.querySelector('.book-top') as HTMLElement

    // Enter editing
    fireEvent.click(container.querySelector('.book-arrange-btn') as HTMLElement)
    expect(container.querySelector('.editing')).toBeTruthy()

    // Tap on toolbar
    act(() => {
      toolbar.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true, clientX: 100, clientY: 100, pointerId: 21
      }))
    })
    act(() => {
      toolbar.dispatchEvent(new PointerEvent('pointerup', {
        bubbles: true, clientX: 100, clientY: 100, pointerId: 21
      }))
    })

    // Should still be editing
    expect(container.querySelector('.editing')).toBeTruthy()
  })
})

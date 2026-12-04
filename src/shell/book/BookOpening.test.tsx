import { StrictMode } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BookOpening, _resetIntroPlayed } from './BookOpening'

vi.mock('./art/book-tall.webp', () => ({ default: 'book-tall.webp' }))
vi.mock('./art/book-cover-v1.webp', () => ({ default: 'book-cover-v1.webp' }))

let motionMatches = false
let motionListeners: Array<(e: { matches: boolean }) => void> = []

beforeEach(() => {
  _resetIntroPlayed()
  motionMatches = false
  motionListeners = []
  vi.useFakeTimers()

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('reduced-motion') ? motionMatches : false,
      media: query,
      addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
        if (query.includes('reduced-motion')) motionListeners.push(cb)
      },
      removeEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
        motionListeners = motionListeners.filter(l => l !== cb)
      },
    })),
  })
})

afterEach(() => {
  vi.useRealTimers()
  cleanup()
})

describe('BookOpening lifecycle', () => {
  it('calls onDone after fallback timeout', () => {
    const onDone = vi.fn()
    render(<BookOpening onDone={onDone} />)
    expect(onDone).not.toHaveBeenCalled()
    expect(screen.getByRole('button')).toBeTruthy()

    act(() => { vi.advanceTimersByTime(3350) })
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('skip button calls onDone immediately', () => {
    const onDone = vi.fn()
    render(<BookOpening onDone={onDone} />)
    act(() => { screen.getByRole('button').click() })
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('skip remains done after remaining timers fire', () => {
    const onDone = vi.fn()
    render(<BookOpening onDone={onDone} />)
    act(() => { screen.getByRole('button').click() })
    expect(onDone).toHaveBeenCalledTimes(1)

    // Advance past all timeouts — should not call again
    act(() => { vi.advanceTimersByTime(5000) })
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})

describe('BookOpening no-replay', () => {
  it('second mount (genuine) skips immediately', () => {
    const onDone1 = vi.fn()
    const { unmount } = render(<BookOpening onDone={onDone1} />)
    expect(onDone1).not.toHaveBeenCalled()
    unmount()

    const onDone2 = vi.fn()
    render(<BookOpening onDone={onDone2} />)
    expect(onDone2).toHaveBeenCalledTimes(1)
  })

  it('StrictMode double-mount does NOT skip the first intro', () => {
    // Render BookOpening wrapped in real React.StrictMode
    const onDone = vi.fn()
    const { container } = render(
      <StrictMode>
        <BookOpening onDone={onDone} />
      </StrictMode>
    )

    // After double-mount + effect replay, overlay should exist and onDone still zero
    expect(container.querySelector('.bo-overlay')).toBeTruthy()
    expect(onDone).not.toHaveBeenCalled()

    // Advance timers to completion
    act(() => { vi.advanceTimersByTime(3350) })
    // Should have called onDone exactly once (not twice from double-mount)
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('separate genuine remount after StrictMode still skips', () => {
    const onDone1 = vi.fn()
    const { unmount } = render(
      <StrictMode>
        <BookOpening onDone={onDone1} />
      </StrictMode>
    )
    expect(onDone1).not.toHaveBeenCalled()
    unmount()

    // Genuine second mount (not in StrictMode) sees introPlayed=true and skips
    const onDone2 = vi.fn()
    render(<BookOpening onDone={onDone2} />)
    expect(onDone2).toHaveBeenCalledTimes(1)
  })
})

describe('BookOpening reduced motion', () => {
  it('skips immediately with reduced motion', () => {
    motionMatches = true
    const onDone = vi.fn()
    render(<BookOpening onDone={onDone} />)
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('finishes if reduced motion preference changes mid-intro', () => {
    const onDone = vi.fn()
    render(<BookOpening onDone={onDone} />)
    expect(onDone).not.toHaveBeenCalled()

    act(() => { motionListeners.forEach(cb => cb({ matches: true })) })
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})

describe('BookOpening cleanup', () => {
  it('cleans up timers on unmount without calling onDone', () => {
    const onDone = vi.fn()
    const { unmount } = render(<BookOpening onDone={onDone} />)
    unmount()
    act(() => { vi.advanceTimersByTime(5000) })
    expect(onDone).not.toHaveBeenCalled()
  })
})

describe('BookOpening re-render stability', () => {
  it('parent re-render with new onDone does not skip or restart intro', () => {
    const onDone1 = vi.fn()
    const { rerender, container } = render(<BookOpening onDone={onDone1} />)
    expect(onDone1).not.toHaveBeenCalled()

    // Parent re-renders with a new callback
    const onDone2 = vi.fn()
    rerender(<BookOpening onDone={onDone2} />)

    // Intro should still be running, not skipped
    expect(onDone1).not.toHaveBeenCalled()
    expect(onDone2).not.toHaveBeenCalled()
    expect(container.querySelector('.bo-overlay')).toBeTruthy()

    // Let it finish — should call the LATEST onDone
    act(() => { vi.advanceTimersByTime(3350) })
    expect(onDone2).toHaveBeenCalledTimes(1)
    expect(onDone1).not.toHaveBeenCalled()
  })
})

describe('BookOpening DOM structure', () => {
  it('renders overlay with 3D book structure', () => {
    const onDone = vi.fn()
    const { container } = render(<BookOpening onDone={onDone} />)
    expect(container.querySelector('.bo-overlay')).toBeTruthy()
    expect(container.querySelector('.bo-cover')).toBeTruthy()
    expect(container.querySelector('.bo-back')).toBeTruthy()
    expect(container.querySelector('.bo-right-page')).toBeTruthy()
    expect(container.querySelector('.bo-leaf-1')).toBeTruthy()
    expect(container.querySelector('.bo-leaf-2')).toBeTruthy()
  })

  it('bo-animate class retained during zoom and dissolve phases', () => {
    const onDone = vi.fn()
    const { container } = render(<BookOpening onDone={onDone} />)

    // Initially animating
    expect(container.querySelector('.bo-animate')).toBeTruthy()

    // Advance to zoom phase
    act(() => { vi.advanceTimersByTime(2100) })
    // Should have bo-animate and bo-zoom
    expect(container.querySelector('.bo-animate')).toBeTruthy()
    expect(container.querySelector('.bo-zoom')).toBeTruthy()
    expect(container.querySelector('.bo-dissolve')).toBeFalsy()

    // Advance to dissolve phase
    act(() => { vi.advanceTimersByTime(850) })
    // Should have bo-animate, bo-dissolve, and bo-zoom (retained to hold final transforms)
    expect(container.querySelector('.bo-animate')).toBeTruthy()
    expect(container.querySelector('.bo-dissolve')).toBeTruthy()
    expect(container.querySelector('.bo-zoom')).toBeTruthy()
  })
})

describe('BookOpening transitionEnd filtering', () => {
  it('ignores transitionEnd from child elements', () => {
    const onDone = vi.fn()
    const { container } = render(<BookOpening onDone={onDone} />)

    // Advance to dissolve
    act(() => { vi.advanceTimersByTime(2100) })

    // Fire a transitionEnd from a child (not the overlay itself)
    const child = container.querySelector('.bo-backdrop')!
    const overlay = container.querySelector('.bo-overlay')!
    const childEvent = new Event('transitionend', { bubbles: true }) as any
    childEvent.propertyName = 'opacity'
    Object.defineProperty(childEvent, 'target', { value: child })
    Object.defineProperty(childEvent, 'currentTarget', { value: overlay })
    act(() => { overlay.dispatchEvent(childEvent) })

    // Should NOT have finished from the child event
    // (fallback timeout will finish it, but we haven't reached that)
    // We check it hasn't been called YET from this event
    expect(onDone).not.toHaveBeenCalled()
  })
})

describe('BookOpening skip during zoom', () => {
  it('skip button during zoom phase calls onDone once, retains final pose', () => {
    const onDone = vi.fn()
    const { container } = render(<BookOpening onDone={onDone} />)

    // Advance to zoom phase (2100ms)
    act(() => { vi.advanceTimersByTime(2100) })
    expect(container.querySelector('.bo-zoom')).toBeTruthy()
    expect(container.querySelector('.bo-dissolve')).toBeFalsy()

    // Skip during zoom
    act(() => { screen.getByRole('button').click() })
    expect(onDone).toHaveBeenCalledTimes(1)

    // Overlay should be gone
    expect(container.querySelector('.bo-overlay')).toBeFalsy()

    // Advance beyond fallback timeout
    act(() => { vi.advanceTimersByTime(2000) })
    // Should still be called only once (not twice)
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})

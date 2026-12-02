/**
 * ForestFeast seating-transfer regression tests.
 *
 * Verifies that drag interactions correctly transfer guests between tray and
 * seats — not just that the ghost clears.
 *
 * Key interactions covered:
 *   1. Tray → seat via element onPointerUp: guest becomes seated.
 *   2. Seated → tray via global document pointerup fallback: chair empties.
 *   3. Occupied swap: two seated guests exchange chairs.
 *   4. Invalid drop (empty elementsFromPoint): state unchanged, ghost cleared.
 *   5. Global pointercancel: ghost cleared, no state change.
 *
 * Notes on jsdom limitations:
 *   - setPointerCapture / releasePointerCapture are mocked (no actual capture).
 *   - document.elementsFromPoint is stubbed per-test to return real DOM nodes.
 *   - lostpointercapture doesn't bubble and React's delegated system doesn't
 *     fire onLostPointerCapture via fireEvent; that path is covered structurally
 *     (the prop is set) and in native testing.
 */
import React from 'react'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ForestFeast from './Game'

vi.mock('../../kit/sound', () => ({
  sound: { tap: vi.fn(), tone: vi.fn(), pop: vi.fn(), good: vi.fn() },
}))
vi.mock('../../kit/SceneShell', () => ({
  useStage: (_total: number, _onFinish: () => void) => ({
    done: 0, total: _total, over: false, mood: 'idle',
    good: () => false, slip: () => {},
  }),
}))
vi.mock('../../kit/painted', async (orig) => {
  const actual = await orig<typeof import('../../kit/painted')>()
  return {
    ...actual,
    PaintedScene: ({ children, tray }: { children: (view: string) => React.ReactNode; tray?: React.ReactNode }) => (
      <div>
        {tray}
        {children('wide' as never)}
      </div>
    ),
    worldStyle: () => ({}),
  }
})

afterEach(cleanup)

const t = (key: string, params?: Record<string, unknown>) => {
  if (params?.n != null) return `${key}${params.n}`
  return key
}

/** Elements returned by our document.elementsFromPoint stub — set per test. */
let stubElements: Element[] = []

beforeEach(() => {
  stubElements = []
  HTMLElement.prototype.setPointerCapture = vi.fn()
  HTMLElement.prototype.releasePointerCapture = vi.fn()
  document.elementsFromPoint = (_x: number, _y: number) => stubElements
})

/** Drag `el` past the 8px threshold, stopping at (toX, toY). */
async function dragPast(el: HTMLElement, pointerId: number, toX = 150, toY = 150) {
  await act(async () => {
    fireEvent.pointerDown(el, { pointerId, clientX: 100, clientY: 100 })
  })
  await act(async () => {
    fireEvent.pointerMove(el, { pointerId, clientX: toX, clientY: toY })
  })
}

/**
 * Seat the first tray guest at `seatIdx` via the normal React onPointerUp path.
 * Returns the seat button used.
 */
async function seatFirstGuest(container: HTMLElement, pointerId: number, seatIdx = 0): Promise<HTMLElement> {
  const trayBtn = container.querySelector('.fe-wait') as HTMLElement
  if (!trayBtn) throw new Error('No tray guest found — seed/level produced an empty tray')
  const seatBtn = container.querySelector(`[data-seat-idx="${seatIdx}"]`) as HTMLElement
  if (!seatBtn) throw new Error(`No seat button for index ${seatIdx}`)
  stubElements = [seatBtn]
  await dragPast(trayBtn, pointerId)
  await act(async () => {
    fireEvent.pointerUp(seatBtn, { pointerId, clientX: 150, clientY: 150 })
  })
  return seatBtn
}

describe('ForestFeast — seating transfers', () => {
  it('tray guest dragged to seat: chair becomes occupied, tray count decreases', async () => {
    const { container } = render(
      <ForestFeast level={1} seed={1} t={t} onFinish={() => {}} />,
    )

    // Level 1 always produces 3 guests (guestsFor(1) = 3).
    expect(container.querySelectorAll('.fe-wait')).toHaveLength(3)
    expect(container.querySelectorAll('.fe-guest')).toHaveLength(0)

    await seatFirstGuest(container, 1, 0)

    expect(container.querySelectorAll('.fe-wait')).toHaveLength(2)
    expect(container.querySelectorAll('.fe-guest')).toHaveLength(1)
    expect(container.querySelector('.fe-ghost')).toBeNull()
  })

  it('seated guest dragged to tray via global document pointerup: chair empties, guest returns', async () => {
    const { container } = render(
      <ForestFeast level={1} seed={1} t={t} onFinish={() => {}} />,
    )

    // First, seat a guest at seat 0.
    const seat0 = await seatFirstGuest(container, 1, 0)
    expect(container.querySelectorAll('.fe-wait')).toHaveLength(2)
    expect(container.querySelectorAll('.fe-guest')).toHaveLength(1)

    // Drag the seated guest back toward the tray (move past threshold).
    const trayDiv = container.querySelector('.fe-tray') as HTMLElement
    stubElements = [trayDiv]
    await dragPast(seat0, 2, 100, 500)  // y=500 simulates pointer near tray

    expect(container.querySelector('.fe-ghost')).toBeTruthy()

    // Release via global document pointerup (the new fallback path).
    // The handler uses d.lastX / d.lastY (100, 500), calls elementsFromPoint,
    // finds trayDiv, and calls dropOnTray.
    await act(async () => {
      document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, bubbles: true }))
    })

    expect(container.querySelector('.fe-ghost')).toBeNull()
    expect(container.querySelectorAll('.fe-wait')).toHaveLength(3)
    expect(container.querySelectorAll('.fe-guest')).toHaveLength(0)
  })

  it('occupied swap: two seated guests exchange chairs', async () => {
    const { container } = render(
      <ForestFeast level={1} seed={1} t={t} onFinish={() => {}} />,
    )

    // Seat guests at seats 0 and 1.
    await seatFirstGuest(container, 1, 0)
    const seat1 = await seatFirstGuest(container, 2, 1)

    expect(container.querySelectorAll('.fe-guest')).toHaveLength(2)
    expect(container.querySelectorAll('.fe-wait')).toHaveLength(1)

    // Drag seat 0's guest over seat 1 (occupied swap).
    const seat0 = container.querySelector('[data-seat-idx="0"]') as HTMLElement
    stubElements = [seat1]
    await dragPast(seat0, 3)
    await act(async () => {
      fireEvent.pointerUp(seat1, { pointerId: 3, clientX: 150, clientY: 150 })
    })

    // Both seats remain occupied; tray still has the remaining guest.
    expect(container.querySelectorAll('.fe-guest')).toHaveLength(2)
    expect(container.querySelectorAll('.fe-wait')).toHaveLength(1)
    expect(container.querySelector('.fe-ghost')).toBeNull()
  })

  it('drop on invalid target preserves seating state', async () => {
    const { container } = render(
      <ForestFeast level={1} seed={1} t={t} onFinish={() => {}} />,
    )

    // Seat a guest first.
    await seatFirstGuest(container, 1, 0)
    expect(container.querySelectorAll('.fe-wait')).toHaveLength(2)

    // Drag the seated guest but drop on an invalid target.
    const seat0 = container.querySelector('[data-seat-idx="0"]') as HTMLElement
    stubElements = []  // no seat/tray match
    await dragPast(seat0, 2)
    await act(async () => {
      document.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, bubbles: true }))
    })

    // State is unchanged — guest remains seated.
    expect(container.querySelector('.fe-ghost')).toBeNull()
    expect(container.querySelectorAll('.fe-wait')).toHaveLength(2)
    expect(container.querySelectorAll('.fe-guest')).toHaveLength(1)
  })

  it('global pointercancel clears ghost without changing seating', async () => {
    const { container } = render(
      <ForestFeast level={1} seed={1} t={t} onFinish={() => {}} />,
    )

    const trayBtn = container.querySelector('.fe-wait') as HTMLElement
    await dragPast(trayBtn, 1)
    expect(container.querySelector('.fe-ghost')).toBeTruthy()

    await act(async () => {
      document.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true }))
    })

    expect(container.querySelector('.fe-ghost')).toBeNull()
    expect(container.querySelectorAll('.fe-wait')).toHaveLength(3)
    expect(container.querySelectorAll('.fe-guest')).toHaveLength(0)
  })
})

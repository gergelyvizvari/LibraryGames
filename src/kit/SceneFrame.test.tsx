import { useEffect } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isFavourite, loadProgress } from './progress'
import { SceneFrame } from './SceneFrame'
import type { GameDef } from './types'

const icon: GameDef['meta']['icon'] = [['base', '#ffcc00', <circle cx="24" cy="24" r="20" />]]
const quick: GameDef = {
  meta: { id: 'quick-scene', skill: 'logic', icon, color: '#54a0ff', added: '2026-11-10', scene: true },
  strings: { en: { title: 'Quick', howTo: 'It ends.', 'sticker.one': 'One', 'sticker.two': 'Two', 'sticker.three': 'Three', 'sticker.four': 'Four', 'sticker.five': 'Five' } },
  stickers: ['one', 'two', 'three', 'four', 'five'].map((n) => ({ name: `sticker.${n}`, art: `${n}.webp` })),
  load: async () => ({
    default: ({ onFinish }) => {
      useEffect(() => onFinish({ score: 10, accuracy: 1 }), [])
      return null
    },
  }),
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})

describe('SceneFrame', () => {
  it('keeps the game among the favourites from inside the game', () => {
    render(<SceneFrame game={quick} onHome={() => {}} />)
    fireEvent.click(screen.getByLabelText('Add to favourites'))
    expect(isFavourite(loadProgress(), 'quick-scene')).toBe(true)
    fireEvent.click(screen.getByLabelText('Remove from favourites'))
    expect(isFavourite(loadProgress(), 'quick-scene')).toBe(false)
  })

  it("shows all of the game's stickers when the new sticker is tapped", async () => {
    vi.useFakeTimers()
    render(<SceneFrame game={quick} onHome={() => {}} />)
    for (let i = 0; i < 4; i++) await act(async () => vi.advanceTimersByTime(500))
    fireEvent.click(screen.getByText(/Stickers: 1 of 5/))
    const popup = screen.getByRole('dialog', { name: 'Stickers of Quick' })
    expect(popup.querySelectorAll('.album-got')).toHaveLength(1)
    expect(popup.querySelectorAll('.album-missing')).toHaveLength(4)
    fireEvent.click(screen.getByLabelText('Close'))
    expect(screen.queryByRole('dialog', { name: 'Stickers of Quick' })).toBeNull()
  })
})

describe('SceneFrame as an adventure mission', () => {
  it('reports a finished stage once and offers the way back to the forest first', async () => {
    vi.useFakeTimers()
    const done = vi.fn()
    const home = vi.fn()
    render(<SceneFrame game={quick} onHome={home} onDone={done} quest />)
    for (let i = 0; i < 4; i++) await act(async () => vi.advanceTimersByTime(500))
    expect(done).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getAllByRole('button', { name: /Back to the forest/ }).at(-1)!)
    expect(home).toHaveBeenCalled()
  })

  it('leaving before the end reports nothing', () => {
    const never: GameDef = { ...quick, load: async () => ({ default: () => null }) }
    const done = vi.fn()
    const home = vi.fn()
    render(<SceneFrame game={never} onHome={home} onDone={done} quest />)
    fireEvent.click(screen.getByLabelText('Back to the forest'))
    expect(home).toHaveBeenCalled()
    expect(done).not.toHaveBeenCalled()
  })
})

describe('SceneFrame as an expedition mission', () => {
  it('shows the correct back label for the valley', async () => {
    vi.useFakeTimers()
    const home = vi.fn()
    render(<SceneFrame game={quick} onHome={home} expedition />)
    expect(screen.getByLabelText('Back to the valley')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Back to the valley'))
    expect(home).toHaveBeenCalled()
  })
})

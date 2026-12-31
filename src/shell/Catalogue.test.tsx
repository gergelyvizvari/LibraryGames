import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { games } from '../games/registry'
import { LocaleContext, type Locale } from '../i18n'
import { Catalogue, type BrowseState } from './Catalogue'

function open(locale: Locale = 'en', saved: { current: BrowseState } = { current: { query: '', filter: 'all', top: 0 } }) {
  const onPlay = vi.fn()
  const view = render(
    <LocaleContext.Provider value={locale}>
      <Catalogue saved={saved} onPlay={onPlay} onBoard={vi.fn()} onStickers={vi.fn()} onLocale={vi.fn()} />
    </LocaleContext.Provider>,
  )
  return { ...view, onPlay, saved }
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

it.each(['en', 'hu'] as const)('shows a title and action for each game in %s', locale => {
  const { container } = open(locale)
  expect(container.querySelectorAll('article')).toHaveLength(games.length)
  for (const game of games) {
    const strings = game.strings[locale]!
    expect(screen.getByText(strings.preview).closest('button')?.textContent).toContain(strings.title)
  }
})

it('finds an unaccented Hungarian title, launches once and restores the filtered list', () => {
  const { container, saved, onPlay, unmount } = open()
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'maths' } })
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'oraleso' } })
  expect(container.querySelectorAll('article')).toHaveLength(1)
  container.querySelector('.catalogue')!.scrollTop = 90
  fireEvent.click(screen.getByText('Clock Catch'))
  expect(onPlay).toHaveBeenCalledExactlyOnceWith('clock-catch')
  unmount()
  const next = open('hu', saved)
  expect(screen.getByText('Óraleső')).toBeTruthy()
  expect(next.container.querySelector('.catalogue')!.scrollTop).toBe(90)
  expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('maths')
})

it('saves and removes favourites without launching the game', () => {
  const { container, onPlay } = open()
  fireEvent.click(container.querySelector('.fav-btn')!)
  fireEvent.click(container.querySelector('.cat-favs')!)
  expect(container.querySelectorAll('article')).toHaveLength(1)
  fireEvent.click(container.querySelector('.fav-btn')!)
  expect(container.querySelectorAll('article')).toHaveLength(0)
  expect(onPlay).not.toHaveBeenCalled()
})

it('omits keyboard-only games on touch devices', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const { container } = open()
  expect(container.querySelectorAll('article')).toHaveLength(games.filter(g => !g.meta.keyboard).length)
})

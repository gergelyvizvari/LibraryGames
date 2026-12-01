import { useEffect, useState, type CSSProperties } from 'react'
import { gameById } from '../../games/registry'
import { makeGameT, useLocale, useT, type Locale } from '../../i18n'
import { Glow } from '../../kit/Glow'
import { LanternGlyph } from '../../kit/lantern'
import { sound } from '../../kit/sound'
import type { GameDef } from '../../kit/types'
import { StickerIcon } from '../StickerIcon'
import { Tools } from '../Tools'
import closed from './art/book-closed.webp'
import tall from './art/book-tall.webp'
import wide from './art/book-wide.webp'

/** The games kept on the storybook home, in the order their bubbles rise out of the book. */
export const BOOK_GAMES = [
  'feed-monster', 'acorn-shop', 'puppy-spots', 'rainbow-mix', 'pegasus-post', 'hedgehog-post', 'color-sort',
  'forest-feast', 'clock-catch', 'how-many', 'bridge-builder', 'shadow-match', 'pair-rush', 'animal-sounds',
  'rhyme-time', 'story-order', 'country-map', 'uk-map', 'continent-sort', 'firefly-night',
]

/** How many bubbles float over the book at once; the rest are a swipe away. */
const PER_PAGE = 6

/** Where the bubbles of one page float, in % of the sky (the part of the screen above the book), and their size. */
const SPOTS = {
  tall: [
    { x: 27, y: 15, r: 1 }, { x: 73, y: 21, r: 0.94 }, { x: 25, y: 49, r: 0.92 },
    { x: 74, y: 55, r: 1 }, { x: 35, y: 82, r: 0.86 }, { x: 72, y: 88, r: 0.8 },
  ],
  wide: [
    { x: 14, y: 30, r: 0.95 }, { x: 31, y: 62, r: 0.9 }, { x: 41, y: 22, r: 1 },
    { x: 60, y: 24, r: 1 }, { x: 70, y: 64, r: 0.9 }, { x: 86, y: 32, r: 0.95 },
  ],
}

/**
 * The storybook home: a painted open book glowing at the bottom of the screen, and the games floating above it in
 * soap bubbles that rose out of its pages. A tap on a bubble opens the game.
 */
export function BookHome({
  onPlay,
  onLocale,
  onStickers,
  onAdventure,
}: {
  onPlay: (id: string) => void
  onLocale: (locale: Locale) => void
  onStickers: () => void
  onAllGames: () => void
  onAdventure: () => void
}) {
  const locale = useLocale()
  const t = useT()
  const [upright, setUpright] = useState(() => window.innerHeight >= window.innerWidth)
  const [page, setPage] = useState(0)
  useEffect(() => {
    const on = () => setUpright(window.innerHeight >= window.innerWidth)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const all = BOOK_GAMES.map(gameById).filter((g): g is GameDef => !!g)
  const pages = Math.ceil(all.length / PER_PAGE)
  const shown = all.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE)
  const spots = upright ? SPOTS.tall : SPOTS.wide
  return (
    <div className={`book ${upright ? 'book-tall' : 'book-wide'}`}>
      <img className="book-art" src={upright ? tall : wide} alt="" draggable={false} />
      {/* The same scene with the book still shut: it melts away as the book opens in a burst of light. */}
      <img className="book-art book-shut" src={closed} alt="" draggable={false} />
      <div className="book-burst" />
      <Glow at={{ x: 50, y: upright ? 72 : 78 }} />
      <div className="book-sky" key={page}>
        {shown.map((g, i) => {
          const s = spots[i]
          return (
            <button
              key={g.meta.id}
              className="book-bubble"
              style={{ left: `${s.x}%`, top: `${s.y}%`, '--r': s.r, '--i': i } as CSSProperties}
              onClick={() => onPlay(g.meta.id)}
            >
              <span className="book-float">
                <span className="book-glass">
                  {g.meta.thumb && <img src={g.meta.thumb} alt="" draggable={false} />}
                </span>
                <span className="book-name">{makeGameT(g.strings, locale)('title')}</span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="book-top">
        <button className="wm-tool" aria-label={t('stickers.title')} title={t('stickers.title')} onClick={onStickers}>
          <StickerIcon />
        </button>
        {/* The one way into the adventure: a glowing lantern, so it reads without words. */}
        <button className="book-adventure" onClick={() => (sound.tap(), onAdventure())}>
          <span className="book-adventure-disc" aria-hidden>
            <LanternGlyph />
          </span>
          {t('adventure.enter')}
        </button>
        <Tools onLocale={onLocale} />
      </div>
      <div className="book-pages">
        {Array.from({ length: pages }, (_, i) => (
          <button key={i} className={`book-dot${i === page ? ' on' : ''}`} aria-label={`${i + 1}`} onClick={() => setPage(i)} />
        ))}
      </div>
    </div>
  )
}

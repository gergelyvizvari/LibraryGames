import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { shownGames } from '../games/registry'
import { locales, makeGameT, translate, useLocale, useT, type Locale } from '../i18n'
import { FavButton, Heart } from '../kit/FavButton'
import { Icon } from '../kit/icon'
import { isFavourite, loadProgress, toggleFavourite } from '../kit/progress'
import { skills, type Skill } from '../kit/types'
import { CategoryGlyph } from './book/CategoryGlyph'
import { defaultBookOrder } from './book/bookOrder'
import { logoIcon } from './logo'
import { search } from './search'
import { StickerIcon } from './StickerIcon'
import { Tools } from './Tools'
import './catalogue.css'

type Filter = 'all' | 'favourites' | Skill
export type BrowseState = { filter: Filter; query: string; top: number }

interface Props {
  saved: RefObject<BrowseState>
  onBoard: () => void
  onPlay: (id: string) => void
  onStickers: () => void
  onLocale: (locale: Locale) => void
}

export function Catalogue({ saved, onBoard, onPlay, onStickers, onLocale }: Props) {
  const t = useT()
  const locale = useLocale()
  const [progress, setProgress] = useState(loadProgress)
  const [filter, setFilter] = useState(saved.current.filter)
  const [query, setQuery] = useState(saved.current.query)
  const pane = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    const el = pane.current!
    el.scrollTop = saved.current.top
    return () => { saved.current.top = el.scrollTop }
  }, [saved])

  const index = useMemo(() => {
    const games = shownGames()
    const order = defaultBookOrder(games.map(g => g.meta.id))
    return games.sort((a, b) => order.indexOf(a.meta.id) - order.indexOf(b.meta.id)).map(g => ({
      item: g,
      titles: locales.map(l => makeGameT(g.strings, l)('title')),
      aliases: locales.map(l => g.strings[l]?.aliases ?? ''),
      more: locales.flatMap(l => [translate(l, `skill.${g.meta.skill}`), ...['preview', 'howTo'].map(key => makeGameT(g.strings, l)(key))]),
    }))
  }, [])
  const filters: Filter[] = ['all', 'favourites', ...skills.filter(s => index.some(e => e.item.meta.skill === s))]
  const label = (f: Filter) => f === 'all' ? t('catalogue.all') : f === 'favourites' ? t('fav.title') : t(`skill.${f}`)
  const matches = query.trim() ? search(index, query) : index.map(e => e.item)
  const results = matches.filter(g => filter === 'favourites' ? isFavourite(progress, g.meta.id) : filter === 'all' || filter === g.meta.skill)
  const change = (f: Filter, q: string) => {
    saved.current = { filter: f, query: q, top: 0 }
    setFilter(f)
    setQuery(q)
    pane.current!.scrollTop = 0
  }

  return (
    <div className="catalogue" ref={pane}>
      <header className="cat-bar">
        <div className="cat-brand"><Icon icon={logoIcon} />{t('appName')}</div>
        <div className="cat-search">
          <svg viewBox="0 0 24 24" aria-hidden><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input ref={input} aria-label={t('find.label')} placeholder={t('find.placeholder')} value={query}
            onChange={e => change(filter, e.target.value)} onKeyDown={e => { if (e.key === 'Escape') change(filter, '') }} />
          {query && <button aria-label={t('find.clear')} onClick={() => { change(filter, ''); input.current?.focus() }}>×</button>}
        </div>
        <button className="cat-album" onClick={onStickers} aria-label={t('stickers.title')}>
          <StickerIcon /><span>{t('stickers.short')}</span>
        </button>
        <Tools compact onLocale={onLocale} />
      </header>
      <div className="cat-layout">
        <nav aria-label={t('catalogue.choose')}>
          <select aria-label={t('catalogue.choose')} value={filter} onChange={e => change(e.target.value as Filter, '')}>
            {filters.map(f => <option key={f} value={f}>{label(f)}</option>)}
          </select>
          {filters.map(f => (
            <button key={f} className={f === 'favourites' ? 'cat-favs' : undefined} aria-pressed={filter === f} onClick={() => change(filter === f ? 'all' : f, '')}>
              {f === 'all' ? <svg viewBox="0 0 24 24" aria-hidden><path fill="currentColor" d="M2 2h9v9H2zm11 0h9v9h-9zM2 13h9v9H2zm11 0h9v9h-9z"/></svg>
                : f === 'favourites' ? <Heart /> : <CategoryGlyph skill={f} />}
              {label(f)}
            </button>
          ))}
        </nav>
        <section>
          <div className="cat-heading">
            <h1 aria-live="polite">{query.trim() ? t('find.found', { n: results.length }) : label(filter)}</h1>
            <button onClick={onBoard}>{t('catalogue.board')} <span aria-hidden>→</span></button>
          </div>
          <div className="cat-games">
            {results.map(({ meta, strings }) => {
              const gt = makeGameT(strings, locale)
              return (
                <article key={meta.id} aria-label={gt('title')}>
                  <button className="cat-play" onClick={() => onPlay(meta.id)}>
                    <img src={meta.thumb} loading="lazy" alt="" />
                    <strong>{gt('title')}</strong>
                    <span>{gt('preview')}</span>
                  </button>
                  <FavButton on={isFavourite(progress, meta.id)} onToggle={() => setProgress(toggleFavourite(meta.id))} />
                </article>
              )
            })}
          </div>
          {!results.length && <div className="cat-empty">
            <p>{query.trim() ? t('find.none') : t('catalogue.empty')}</p>
            <button onClick={() => change('all', '')}>{t('catalogue.all')}</button>
          </div>}
          <footer><a href="#/privacy">{t('privacyLink')}</a></footer>
        </section>
      </div>
    </div>
  )
}

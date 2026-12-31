import { useEffect, useRef, useState } from 'react'
import { gameById } from '../games/registry'
import { detectLocale, LocaleContext, saveLocale, type Locale } from '../i18n'
import { GameFrame } from '../kit/GameFrame'
import { daySeed } from '../kit/random'
import { Catalogue, type BrowseState } from './Catalogue'
import { BookHome } from './book/BookHome'
import { nextGame } from './next'
import { Privacy } from './Privacy'
import { Stickers } from './Stickers'

// Tiny hash router: #/ is the game catalogue,
// #/play/<id> plays a game, #/daily/<id> plays the daily challenge, #/stickers is the sticker album,
// #/privacy is for parents. #/quest/<id> and #/expedition/<id> are legacy; they open the game.
// Unknown/legacy routes (#/adventure, #/explore, #/map, #/games) render the home screen.
function parse(hash: string) {
  const [, mode, id] = hash.replace(/^#/, '').split('/')
  return { mode, id }
}

export function App() {
  const [board, setBoard] = useState(false)
  const browse = useRef<BrowseState>({ filter: 'all', query: '', top: 0 })
  const [route, setRoute] = useState(() => parse(location.hash))
  const [locale, setLocale] = useState(detectLocale)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const changeLocale = (next: Locale) => {
    saveLocale(next)
    setLocale(next)
  }

  useEffect(() => {
    const onHash = () => setRoute(parse(location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (hash: string) => {
    location.hash = hash
  }

  const game = route.id ? gameById(route.id) : undefined
  const play = (id: string, daily?: boolean) => go(`/${daily ? 'daily' : 'play'}/${id}`)

  const isGameRoute = !!game && (route.mode === 'play' || route.mode === 'daily' || route.mode === 'quest' || route.mode === 'expedition')
  const isBook = !isGameRoute && route.mode !== 'privacy' && route.mode !== 'stickers'
  const full = isBook || (isGameRoute && !!game.meta.scene)
  const isStickers = route.mode === 'stickers'

  return (
    <LocaleContext.Provider value={locale}>
      <main className={full ? 'app app-full' : isStickers ? 'app app-wide' : 'app'}>
        {isGameRoute ? (
          <GameFrame
            key={`${route.mode}-${game.meta.id}`}
            game={game}
            seed={route.mode === 'daily' ? daySeed() : undefined}
            daily={route.mode === 'daily'}
            onHome={() => go('/')}
            onNext={route.mode === 'quest' || route.mode === 'expedition' ? undefined : () => go(`/play/${nextGame(game.meta.id).meta.id}`)}
          />
        ) : route.mode === 'privacy' ? (
          <Privacy onHome={() => go('/')} />
        ) : route.mode === 'stickers' ? (
          <Stickers onHome={() => go('/')} onPlay={play} />
        ) : board ? (
          <BookHome onBrowse={() => setBoard(false)} onPlay={play} onLocale={changeLocale} onStickers={() => go('/stickers')} />
        ) : (
          <Catalogue saved={browse} onBoard={() => setBoard(true)} onLocale={changeLocale} onPlay={play} onStickers={() => go('/stickers')} />
        )}
      </main>
    </LocaleContext.Provider>
  )
}

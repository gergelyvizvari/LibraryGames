import { useEffect, useRef, useState } from 'react'
import { gameById } from '../games/registry'
import { detectLocale, LocaleContext, saveLocale, type Locale } from '../i18n'
import { GameFrame } from '../kit/GameFrame'
import { daySeed } from '../kit/random'
import { Home } from './Home'
import { WorldMap } from './map/WorldMap'
import { BookHome } from './book/BookHome'
import { AdventureMap } from './adventure/AdventureMap'
import { recordMission } from './adventure/chapter'
import { ExplorerValley } from './adventure/ExplorerValley'
import { recordDiscovery, VALLEY_GAMES, saveValleyNav, stationOfGame } from './adventure/valley'
import { nextGame } from './next'
import { Privacy } from './Privacy'
import { Stickers } from './Stickers'

// Tiny hash router: #/ is the storybook home (the open book with the games in bubbles), #/games the list of all
// games, #/map the old storybook map, #/play/<id>
// plays a game, #/daily/<id> plays the daily challenge, #/stickers is the sticker album, #/privacy is for parents.
// #/adventure is chapter 1 of the adventure (the Lantern Festival forest), and #/quest/<id> plays one of its missions:
// the game as usual, but "back" leads to the forest and a finished stage moves the chapter on.
// The list is the home screen: it is the easiest place to find a game; the map is one tap away.
function parse(hash: string) {
  const [, mode, id] = hash.replace(/^#/, '').split('/')
  return { mode, id }
}

export function App() {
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
  // For expeditions, only accept valid VALLEY_GAMES IDs
  const isValidExpedition = !!route.id && route.mode === 'expedition' && VALLEY_GAMES.has(route.id)
  const game = (route.mode === 'expedition' && !isValidExpedition) ? undefined : route.id ? gameById(route.id) : undefined
  // The screen shown before this one, so the map knows which game the player has just left.
  const before = useRef(route)
  useEffect(() => {
    before.current = route
  }, [route])
  // Where "back" leads from a game or the album: the list or the map, whichever the player came from.
  const home = useRef('/')
  if (!route.id && (route.mode === 'map' || route.mode === undefined || route.mode === '' || route.mode === 'games' || route.mode === 'explore')) home.current = route.mode === 'map' ? '/map' : route.mode === 'games' ? '/games' : route.mode === 'explore' ? '/explore' : '/'
  const left = before.current.id ? gameById(before.current.id)?.meta.id : undefined
  const play = (id: string, daily?: boolean) => go(`/${daily ? 'daily' : 'play'}/${id}`)
  // Expedition: a valley game played from Explorer Valley (like quest but for the valley region).
  const onMap = route.mode === 'map'
  const onAdventure = !game && route.mode === 'adventure'
  const onExplore = !game && (route.mode === 'explore' || (route.mode === 'expedition' && !isValidExpedition))
  const quest = !!game && route.mode === 'quest'
  const expedition = !!game && route.mode === 'expedition' && isValidExpedition
  const onBook = !game && (route.mode === undefined || route.mode === '' || route.mode === 'book')
  const full = game ? !!game.meta.scene : onMap || onBook || onAdventure || onExplore
  const wide = !game && !onMap && !onBook && !onAdventure && !onExplore && route.mode !== 'privacy'

  return (
    <LocaleContext.Provider value={locale}>
      <main className={full ? 'app app-full' : wide ? 'app app-wide' : 'app'}>
        {game ? (
          <GameFrame
            key={`${route.mode}-${game.meta.id}`}
            game={game}
            seed={route.mode === 'daily' ? daySeed() : undefined}
            daily={route.mode === 'daily'}
            onHome={() => {
              if (expedition) {
                const stationId = stationOfGame(game.meta.id)
                if (stationId) saveValleyNav({ station: stationId, game: game.meta.id })
              }
              go(quest ? '/adventure' : expedition ? '/explore' : home.current)
            }}
            onNext={quest || expedition ? undefined : () => go(`/play/${nextGame(game.meta.id).meta.id}`)}
            onDone={quest ? () => recordMission(game.meta.id) : expedition ? () => {
              const stationId = stationOfGame(game.meta.id)
              if (stationId) saveValleyNav({ station: stationId, game: game.meta.id })
              recordDiscovery(game.meta.id)
            } : undefined}
            quest={quest}
            expedition={expedition}
          />
        ) : route.mode === 'privacy' ? (
          <Privacy onHome={() => go('/')} />
        ) : route.mode === 'stickers' ? (
          <Stickers onHome={() => go(home.current)} onPlay={play} />
        ) : onExplore ? (
          <ExplorerValley onPlay={(id) => go(`/expedition/${id}`)} onBook={() => go('/')} onRegion={() => go('/adventure')} onLocale={changeLocale} />
        ) : onAdventure ? (
          <AdventureMap onPlay={(id) => go(`/quest/${id}`)} onBook={() => go('/')} onLocale={changeLocale} onRegion={() => go('/explore')} />
        ) : onBook ? (
          <BookHome onPlay={play} onLocale={changeLocale} onStickers={() => go('/stickers')} onAllGames={() => go('/games')} onAdventure={() => go('/adventure')} />
        ) : onMap ? (
          <WorldMap onPlay={play} onAllGames={() => go('/games')} onStickers={() => go('/stickers')} onLocale={changeLocale} from={left} />
        ) : (
          <Home onPlay={play} onLocale={changeLocale} onMap={() => go('/map')} onStickers={() => go('/stickers')} />
        )}
      </main>
    </LocaleContext.Provider>
  )
}

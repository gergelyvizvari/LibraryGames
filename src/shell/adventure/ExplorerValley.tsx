import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gameById } from '../../games/registry'
import { makeGameT, useLocale, useT, type AppKey, type Locale } from '../../i18n'
import { Icon } from '../../kit/icon'
import { sound } from '../../kit/sound'
import { speak, stopSpeaking } from '../../kit/voice'
import { useCompactLayout } from '../../kit/useCompactLayout'
import { Tools } from '../Tools'
import valleyArt from './art/explorer-valley-v1.webp'
import {
  STATIONS,
  VALLEY_JUNCTION,
  allDiscovered,
  clearJustDiscovered,
  isDiscovered,
  loadValley,
  loadValleyNav,
  peekJustDiscovered,
  saveValleyNav,
  stationById,
  valleyFoxRoute,
  type StationId,
  type ValleyCompletion,
} from './valley'
import { ART, VALLEY_HEADER, fitValley } from './fit'
import { FoxGuide } from './FoxGuide'
import './explorer-valley.css'

function useScreen() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight })
  const [size, setSize] = useState(read)
  useEffect(() => {
    const on = () => setSize(read())
    window.addEventListener('resize', on)
    window.visualViewport?.addEventListener('resize', on)
    return () => {
      window.removeEventListener('resize', on)
      window.visualViewport?.removeEventListener('resize', on)
    }
  }, [])
  return size
}

const stationNameKey = (id: StationId) => `explore.station.${id}` as AppKey
const stationIntroKey = (id: StationId) => `explore.intro.${id}` as AppKey

/**
 * Explorer Valley: a second illustrated adventure region with eight geography-themed
 * expedition games across four stations. Progress is independent from the forest chapter.
 */
export function ExplorerValley({
  onPlay,
  onBook,
  onRegion,
  onLocale,
}: {
  onPlay: (game: string) => void
  onBook: () => void
  onRegion: (r: 'forest') => void
  onLocale: (locale: Locale) => void
}) {
  const t = useT()
  const locale = useLocale()
  const compact = useCompactLayout()
  const [valley, setValley] = useState<ValleyCompletion>(loadValley)
  const [justDiscoveredGame] = useState(peekJustDiscovered)
  useEffect(() => clearJustDiscovered(), [])

  // --- Nav state: restored from persistent storage ---
  const initNav = loadValleyNav()
  const [selectedStation, setSelectedStationRaw] = useState<StationId | null>(initNav.station)
  const [selectedGame, setSelectedGameRaw] = useState<string | null>(initNav.game)

  const persistNav = useCallback((station: StationId | null, game: string | null) => {
    saveValleyNav({ station, game })
  }, [])

  const selectStation = useCallback((id: StationId) => {
    sound.tap()
    stopSpeaking()
    if (id === selectedStation) return
    setSelectedStationRaw(id)
    setSelectedGameRaw(null)
    persistNav(id, null)
    // Auto-speak the station intro line so the fox's guidance is heard on arrival
    speak(t(stationIntroKey(id)), locale)
  }, [selectedStation, persistNav, t, locale])

  const selectGame = useCallback((gameId: string) => {
    sound.tap()
    const next = gameId === selectedGame ? null : gameId
    setSelectedGameRaw(next)
    persistNav(selectedStation, next)
  }, [selectedGame, selectedStation, persistNav])

  const playGame = useCallback((gameId: string) => {
    sound.tap()
    stopSpeaking()
    persistNav(selectedStation, gameId)
    onPlay(gameId)
  }, [selectedStation, persistNav, onPlay])

  // --- Discovery reward: shown once per session on return from expedition ---
  const [discoveryDismissed, setDiscoveryDismissed] = useState(false)
  const showDiscovery = !!justDiscoveredGame && !discoveryDismissed
  // Reload valley after returning from expedition
  useEffect(() => {
    if (justDiscoveredGame) setValley(loadValley())
  }, [justDiscoveredGame])

  // Auto-speak discovery and all-done feedback
  useEffect(() => {
    if (showDiscovery) speak(t('explore.discovery'), locale)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDiscovery])

  const all = allDiscovered(valley)

  // --- Screen fit: reuse fitForest (same 1448×1086 painting) ---
  const screen = useScreen()
  const panelRef = useRef<HTMLDivElement>(null)
  const [panelH, setPanelH] = useState(140)
  useLayoutEffect(() => {
    const el = panelRef.current
    if (!el) return
    const set = () => setPanelH(Math.round(el.getBoundingClientRect().height))
    set()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fit = fitValley(screen.w, screen.h, panelH)
  const W = ART.w * fit.s
  const H = ART.h * fit.s
  const viewRef = useRef<HTMLDivElement>(null)

  // --- Fox walk controller ---
  // latestTargetRef tracks what the user most recently selected; walkTarget is the
  // station the walk effect is currently routing to (only updated when safe to route).
  const latestTargetRef = useRef<StationId | null>(selectedStation)
  const [walkTarget, setWalkTarget] = useState<StationId | null>(selectedStation)

  // Keep latestTargetRef in sync; only kick walkTarget when no walk is in progress
  // so the current legal route always completes before rerouting.
  useEffect(() => {
    latestTargetRef.current = selectedStation
    if (walkTimer.current === undefined) {
      setWalkTarget(selectedStation)
    }
  }, [selectedStation])

  const foxAtRef = useRef<StationId | null>(selectedStation)
  const [foxPos, setFoxPos] = useState(() => {
    const st = selectedStation ? stationById(selectedStation) : null
    return st ? { ...st.fox } : { ...VALLEY_JUNCTION }
  })
  const [foxWalking, setFoxWalking] = useState(false)
  const [foxFlipped, setFoxFlipped] = useState(
    selectedStation ? stationById(selectedStation).foxFlipped : false,
  )
  const [foxStepMs, setFoxStepMs] = useState(1100)
  const foxVisualPos = useRef(foxPos)
  const walkTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const activeWaypointIdx = useRef<number | null>(null)

  // Pan camera to follow walking fox, then frame arrival point (upright phones)
  useLayoutEffect(() => {
    const el = viewRef.current
    if (!el || !fit.scroll) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

    // While fox is walking, follow fox position; on arrival, frame average of fox + station marker
    const target = selectedStation ? stationById(selectedStation) : null
    const cameraX = foxWalking ? foxPos.x : target ? (target.marker.x + target.fox.x) / 2 / 100 : (VALLEY_JUNCTION.x) / 100

    if (typeof el.scrollTo === 'function') {
      el.scrollTo({ left: Math.max(0, cameraX * W - screen.w / 2), behavior: reduced || !el.dataset.ready ? 'auto' : 'smooth' })
    } else {
      el.scrollLeft = Math.max(0, cameraX * W - screen.w / 2)
    }
    el.dataset.ready = '1'
  }, [fit.scroll, W, screen.w, foxPos.x, foxWalking, selectedStation])

  const readFoxPos = useCallback(() => {
    const anchor = viewRef.current?.querySelector('.adv-guide-anchor') as HTMLElement | null
    if (!anchor) return foxVisualPos.current
    const style = getComputedStyle(anchor)
    const left = parseFloat(style.left)
    const top = parseFloat(style.top)
    const h = parseFloat(style.height)
    const parent = anchor.parentElement
    if (!parent || !parent.offsetWidth || !parent.offsetHeight) return foxVisualPos.current
    return {
      x: (left / parent.offsetWidth) * 100,
      y: (top / parent.offsetHeight) * 100,
      h: (h / parent.offsetHeight) * 100,
    }
  }, [])

  useEffect(() => {
    const from = foxAtRef.current
    const to = walkTarget

    if (from === to) {
      setFoxWalking(false)
      activeWaypointIdx.current = null
      return
    }

    const dstFox = to ? stationById(to).fox : VALLEY_JUNCTION
    const waypoints = to ? valleyFoxRoute(from, to) : []

    const steps = [
      ...waypoints.map((wp) => ({ x: wp.x, y: wp.y, h: wp.h })),
      { x: dstFox.x, y: dstFox.y, h: dstFox.h },
    ]

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reducedMotion) {
      const prevX = foxVisualPos.current.x
      setFoxFlipped(to ? stationById(to).foxFlipped : dstFox.x < prevX)
      setFoxPos({ ...dstFox })
      foxVisualPos.current = { ...dstFox }
      foxAtRef.current = to
      setFoxWalking(false)
      activeWaypointIdx.current = null
      // Chain to latest target if selection changed during snap
      if (latestTargetRef.current !== to) setWalkTarget(latestTargetRef.current)
      return
    }

    const ms = Math.max(150, Math.min(300, Math.floor(1500 / steps.length)))
    setFoxStepMs(ms)
    setFoxWalking(true)

    let idx = 0
    let cancelled = false
    const advance = () => {
      if (cancelled) return
      const prevX = idx === 0 ? foxVisualPos.current.x : steps[idx - 1].x
      const isLast = idx === steps.length - 1
      setFoxFlipped(isLast
        ? (to ? stationById(to).foxFlipped : steps[idx].x < prevX)
        : steps[idx].x < prevX,
      )
      setFoxPos(steps[idx])
      foxVisualPos.current = steps[idx]
      activeWaypointIdx.current = idx
      idx++
      if (idx < steps.length) {
        walkTimer.current = setTimeout(advance, ms)
      } else {
        walkTimer.current = setTimeout(() => {
          walkTimer.current = undefined
          foxAtRef.current = to
          setFoxWalking(false)
          setFoxStepMs(1100)
          activeWaypointIdx.current = null
          // Chain: if latest target changed while walking, start next legal route now
          if (latestTargetRef.current !== to) setWalkTarget(latestTargetRef.current)
        }, ms)
      }
    }

    walkTimer.current = setTimeout(advance, 30)
    return () => { cancelled = true; clearTimeout(walkTimer.current); walkTimer.current = undefined }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walkTarget, readFoxPos])

  useEffect(() => () => stopSpeaking(), [])

  const contextLine = selectedStation
    ? t(stationIntroKey(selectedStation))
    : all ? t('explore.allDone') : t('explore.helper')

  const pin = Math.round(Math.max(44, Math.min(64, W * 0.045)))
  const worldStyle: React.CSSProperties = {
    width: W,
    height: H,
    left: fit.scroll ? 0 : fit.x,
    top: fit.y,
    '--pin': `${pin}px`,
  } as React.CSSProperties

  return (
    <div className={`adv ev-valley${fit.upright ? ' adv-tall' : ' adv-wide'}`}>
      <img className="adv-backdrop" src={valleyArt} alt="" draggable={false} />

      {/* Top bar with controls and station navigation */}
      <div className="adv-top">
        <button
          className="adv-book wm-tool"
          onClick={() => { sound.tap(); onBook() }}
          aria-label={t('adventure.backToBook')}
          title={t('adventure.backToBook')}
        >
          <svg viewBox="0 0 24 24" aria-hidden focusable="false"><path d="M15 5 L8 12 L15 19" /></svg>
        </button>
        <div className="ev-discovery-pill" role="img" aria-label={t('explore.progress', { n: valley.completed.length })}>
          <span className="adv-progress-num">{valley.completed.length}</span>
          <span className="adv-progress-sep">/8</span>
        </div>
        <Tools onLocale={onLocale} compact={compact} />
      </div>

      {/* Station navigation bar: always-visible direct access to all 4 stations */}
      <div className="ev-station-nav" role="tablist" aria-label={t('explore.stations')}>
        {STATIONS.map((station) => {
          const prog = station.games.filter((g) => isDiscovered(valley, g)).length
          const isSelected = station.id === selectedStation
          const complete = prog === 2
          return (
            <button
              key={station.id}
              className={`ev-station-nav-btn${isSelected ? ' ev-station-nav-active' : ''}${complete ? ' ev-station-nav-done' : ''}`}
              onClick={() => selectStation(station.id)}
              role="tab"
              aria-selected={isSelected}
              aria-label={`${t(stationNameKey(station.id))} ${complete ? t('adventure.locationDone') : `${prog}/2`}`}
              title={t(stationNameKey(station.id))}
            >
              <span className="ev-station-nav-icon">
                {gameById(station.games[0]) && <Icon icon={gameById(station.games[0])!.meta.icon} />}
              </span>
              <span className="ev-station-nav-label">{t(stationNameKey(station.id))}</span>
            </button>
          )
        })}
      </div>

      {/* Region switch bar */}
      <div className="adv-region-strip">
        <div className="ev-region-tabs" role="group">
          <button
            className="ev-region-btn"
            onClick={() => { sound.tap(); onRegion('forest') }}
          >
            {t('explore.switchForest')}
          </button>
          <button className="ev-region-btn ev-region-active" aria-current="true" disabled>
            {t('explore.switchValley')}
          </button>
        </div>
      </div>

      {/* Painting with station markers and fox (positioned below 186px header) */}
      <div
        className={`adv-view${fit.scroll ? ' adv-scroll' : ''}`}
        ref={viewRef}
        style={{ top: VALLEY_HEADER, bottom: panelH + 8 }}
      >
        <div className="ev-valley-world" style={worldStyle}>
          <img className="adv-art" src={valleyArt} alt="" draggable={false} />

          {/* Muted ambient particles */}
          <ValleyAmbient />

          {/* Four station pins */}
          {STATIONS.map((station) => {
            const prog = station.games.filter((g) => isDiscovered(valley, g)).length
            const isSelected = station.id === selectedStation
            const complete = prog === 2
            return (
              <button
                key={station.id}
                className={`ev-station-pin${isSelected ? ' ev-station-selected' : ''}${complete ? ' ev-station-complete' : ''}`}
                style={{ left: `${station.marker.x}%`, top: `${station.marker.y}%` }}
                onClick={() => selectStation(station.id)}
                aria-current={isSelected ? 'location' : undefined}
                aria-label={`${t(stationNameKey(station.id))} (${prog}/2)${complete ? `, ${t('adventure.locationDone')}` : ''}`}
                title={t(stationNameKey(station.id))}
              >
                <span className="ev-station-disc">
                  <span className="ev-station-disc-icon">
                    {gameById(station.games[0]) && <Icon icon={gameById(station.games[0])!.meta.icon} />}
                  </span>
                  <span className="ev-station-disc-badge">{complete ? '✓' : `${prog}/2`}</span>
                </span>
              </button>
            )
          })}

          {/* Fox guide */}
          <FoxGuide
            x={foxPos.x}
            y={foxPos.y}
            h={foxPos.h}
            flipped={foxFlipped}
            walking={foxWalking}
            mood={showDiscovery ? 'happy' : 'idle'}
            stepMs={foxStepMs}
            onClick={() => { sound.tap(); stopSpeaking(); speak(contextLine, locale) }}
            label={t('adventure.foxSays', { line: contextLine })}
          />
        </div>
      </div>

      {/* Discovery reward toast */}
      {showDiscovery && (
        <div className="ev-discovery-toast" role="alert">
          <p className="ev-discovery-text">{t('explore.discovery')}</p>
          <button
            className="ev-discovery-ok"
            onClick={() => { sound.tap(); setDiscoveryDismissed(true) }}
          >
            {t('adventure.lookAround')}
          </button>
        </div>
      )}

      {/* Station panel */}
      <div className="ev-panel" ref={panelRef}>
        {selectedStation ? (
          <StationPanel
            stationId={selectedStation}
            valley={valley}
            locale={locale}
            t={t}
            selectedGame={selectedGame}
            onSelectGame={selectGame}
            onPlay={playGame}
          />
        ) : (
          <div className="ev-welcome">
            <p className="ev-welcome-text">{all ? t('explore.allDone') : t('explore.helper')}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// --- Station panel: two game choices + play button ---

function StationPanel({
  stationId,
  valley,
  locale,
  t,
  selectedGame,
  onSelectGame,
  onPlay,
}: {
  stationId: StationId
  valley: ValleyCompletion
  locale: Locale
  t: ReturnType<typeof useT>
  selectedGame: string | null
  onSelectGame: (gameId: string) => void
  onPlay: (gameId: string) => void
}) {
  const station = stationById(stationId)
  const prog = station.games.filter((g) => isDiscovered(valley, g)).length

  return (
    <div className="ev-station-panel">
      <div className="ev-station-head">
        <h2 className="ev-station-name">{t(stationNameKey(stationId))}</h2>
        <span className="ev-station-prog">
          {prog === 2 ? t('adventure.locationDone') : `${prog}/2`}
        </span>
      </div>
      <p className="ev-station-intro">{t(stationIntroKey(stationId))}</p>
      <div className="ev-games-row">
        {station.games.map((gameId) => {
          const def = gameById(gameId)
          const title = def ? makeGameT(def.strings, locale)('title') : gameId
          const done = isDiscovered(valley, gameId)
          const isSelected = selectedGame === gameId
          return (
            <button
              key={gameId}
              className={`ev-game-btn${isSelected ? ' ev-game-selected' : ''}${done ? ' ev-game-done' : ''}`}
              onClick={() => onSelectGame(gameId)}
              aria-label={`${title}${done ? `, ${t('explore.doneMark')}` : ''}`}
              aria-pressed={isSelected}
            >
              <span className="ev-game-icon">{def && <Icon icon={def.meta.icon} />}</span>
              <span className="ev-game-title">{title}</span>
            </button>
          )
        })}
      </div>
      {selectedGame && (
        <div className="ev-play-row">
          <button className="ev-play-btn" onClick={() => onPlay(selectedGame)}>
            {isDiscovered(valley, selectedGame) ? t('explore.playAgain') : t('explore.play')}
          </button>
        </div>
      )}
    </div>
  )
}

// --- Muted ambient life for the valley painting ---

function ValleyAmbient() {
  return (
    <div className="adv-visit-ambient" aria-hidden>
      {[{ x: 12, y: 15, c: '#c8824a', d: 0 }, { x: 88, y: 18, c: '#d49450', d: -6 }, { x: 48, y: 10, c: '#b87040', d: -12 }, { x: 72, y: 55, c: '#c07838', d: -18 }].map((l, i) => (
        <span
          key={i}
          className="ev-ambient-leaf"
          style={{ left: `${l.x}%`, top: `${l.y}%`, background: l.c, animationDelay: `${l.d}s` }}
        />
      ))}
    </div>
  )
}

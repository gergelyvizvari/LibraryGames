import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { gameById } from '../../games/registry'
import { makeGameT, useLocale, useT, type AppKey, type Locale } from '../../i18n'
import './explorer-valley.css'
import { Icon } from '../../kit/icon'
import { sound } from '../../kit/sound'
import { speak, stopSpeaking } from '../../kit/voice'
import { useCompactLayout } from '../../kit/useCompactLayout'
import { Tools } from '../Tools'
import forest from './art/lantern-forest-clean.webp'
import locationVillage from './art/location-village-scale-v2.webp'
import locationMarket from './art/location-market.webp'
import locationMeadow from './art/location-meadow.webp'
import locationRiver from './art/location-river-paths-v2.webp'
import locationHill from './art/location-hill.webp'
import {
  ACTIVITIES,
  ACTIVITY_ANCHORS,
  ACTIVITY_FOX_FEET,
  LOCATIONS,
  SCENE_FOX_DEFAULT,
  sceneRoute,
  activitiesAt,
  clearJustLit,
  finished,
  foxRoute,
  isCompleted,
  loadChapter,
  loadNav,
  locationComplete,
  locationProgress,
  nextAtLocation,
  nextSuggested,
  peekJustLit,
  saveChapter,
  saveNav,
  suggestedLocation,
  type Activity,
  type Chapter,
  type LocationId,
  type NavMode,
} from './chapter'
import { ART, fitForest, fitVisitUpright, fitVisit } from './fit'
import { ForestLights } from './ForestLights'
import { FoxGuide } from './FoxGuide'
import { CheckMark, LocationPicto, ProgressPip } from './pictograms'

/** Decoration overlay SVGs, bundled through Vite so they appear in production builds. */
const _prepArt = import.meta.glob('./art/preparations/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const prepArt: Record<string, string> = {}
for (const [path, url] of Object.entries(_prepArt)) {
  // './art/preparations/hedgehog-post.svg' → 'hedgehog-post'
  const name = path.split('/').pop()!.replace('.svg', '')
  prepArt[name] = url
}

const LOCATION_IMAGES: Record<LocationId, string> = {
  village: locationVillage,
  market: locationMarket,
  meadow: locationMeadow,
  river: locationRiver,
  hill: locationHill,
}

const NOTE = 230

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

const storyKey = (a: Activity) => `adventure.s.${a.game}` as AppKey
const lineKey = (a: Activity) => `adventure.m.${a.game}` as AppKey
const rewardKey = (a: Activity) => `adventure.r.${a.game}` as AppKey
const locKey = (id: LocationId) => `adventure.loc.${id}` as AppKey

/**
 * The Lantern Festival adventure: a painted forest with five place destinations and twenty activities.
 * Children can follow the fox's quest or explore freely. Each completed activity lights up the forest.
 */
export function AdventureMap({
  onPlay,
  onBook,
  onLocale,
  onRegion,
}: {
  onPlay: (game: string) => void
  onBook: () => void
  onLocale: (locale: Locale) => void
  /** Optional: called when the user switches to Explorer Valley. Existing tests omit this. */
  onRegion?: (r: 'valley') => void
}) {
  const t = useT()
  const locale = useLocale()
  const compact = useCompactLayout()
  const [chapter, setChapter] = useState(loadChapter)
  const [lit] = useState(peekJustLit)
  useEffect(() => clearJustLit(), [])
  const all = finished(chapter)

  // --- Navigation state: restored from persistent storage ---
  const nav = useRef(loadNav())
  const [mode, setModeRaw] = useState<NavMode>(nav.current.mode)
  // When finale will trigger (all done, not yet seen), force world view so the decorated forest is visible behind the overlay
  const [view, setViewRaw] = useState<'world' | LocationId>(() =>
    all && !loadChapter().finaleSeen ? 'world' : nav.current.location ?? 'world'
  )
  const [selectedActivity, setSelectedActivityRaw] = useState<string | null>(nav.current.activity)

  const persistNav = useCallback((m: NavMode, loc: LocationId | null, act: string | null) => {
    nav.current = { mode: m, location: loc, activity: act }
    saveNav(nav.current)
  }, [])

  const setMode = useCallback((m: NavMode) => {
    setModeRaw(m)
    persistNav(m, nav.current.location, nav.current.activity)
  }, [persistNav])

  const setView = useCallback((v: 'world' | LocationId) => {
    setViewRaw(v)
    const loc = v === 'world' ? null : v
    setSelectedActivityRaw(null)
    persistNav(nav.current.mode, loc, null)
  }, [persistNav])

  const selectActivity = useCallback((game: string | null) => {
    setSelectedActivityRaw(game)
    persistNav(nav.current.mode, nav.current.location, game)
  }, [persistNav])

  // Finale
  const [finale, setFinale] = useState(() => all && !chapter.finaleSeen)
  // All-games chooser sheet
  const [chooserOpen, setChooserOpen] = useState(false)

  // Quest state: the next suggested activity and its location
  const suggested = nextSuggested(chapter)
  const sugLoc = suggestedLocation(chapter)

  // --- Fox walk controller: waypoint-based travel along the ground path ---
  const foxTarget = view !== 'world' ? view : sugLoc
  const foxAtRef = useRef<LocationId>(foxTarget)
  const [foxPos, setFoxPos] = useState(() => {
    const loc = LOCATIONS.find((l) => l.id === foxTarget)!
    return { ...loc.fox }
  })
  const [foxWalking, setFoxWalking] = useState(false)
  const [foxFlipped, setFoxFlipped] = useState(false)
  const [foxStepMs, setFoxStepMs] = useState(1100)
  const walkTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [foxMood, setFoxMood] = useState<'idle' | 'happy'>(lit ? 'happy' : 'idle')

  // Track last-committed position so interrupted walks continue from wherever the fox actually is
  const foxVisualPos = useRef(foxPos)

  // Read the fox's current rendered position from the overview DOM (mid-transition)
  const readOverviewFoxPos = useCallback(() => {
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

  // Waypoint walk effect: step through intermediate positions along the landscape path
  useEffect(() => {
    const from = foxAtRef.current
    const to = foxTarget

    // Always cancel in-flight walk first, before any early return
    const wasWalking = walkTimer.current !== undefined
    clearTimeout(walkTimer.current)
    walkTimer.current = undefined

    // Read actual rendered position when interrupting a walk
    if (wasWalking) {
      foxVisualPos.current = readOverviewFoxPos()
    }

    if (from === to) {
      // Same location — ensure fox is settled at the right point
      setFoxWalking(false)
      return
    }

    const dstLoc = LOCATIONS.find((l) => l.id === to)!
    const waypoints = foxRoute(from, to)
    const curH = foxVisualPos.current.h

    // Build position sequence: waypoints with interpolated height, plus final destination
    const steps = [
      ...waypoints.map((wp, i) => {
        const t = (i + 1) / (waypoints.length + 1)
        return { x: wp.x, y: wp.y, h: curH + (dstLoc.fox.h - curH) * t }
      }),
      { x: dstLoc.fox.x, y: dstLoc.fox.y, h: dstLoc.fox.h },
    ]

    // Reduced motion: snap directly to destination
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (reducedMotion) {
      // Compute facing from current position before overwriting
      const prevX = foxVisualPos.current.x
      const pos = { ...dstLoc.fox }
      setFoxFlipped(pos.x < prevX)
      setFoxPos(pos)
      foxVisualPos.current = pos
      foxAtRef.current = to
      setFoxWalking(false)
      return
    }

    // Timing: ~1.5s total, 150–300ms per step
    const ms = Math.max(150, Math.min(300, Math.floor(1500 / steps.length)))
    setFoxStepMs(ms)
    setFoxWalking(true)

    let idx = 0
    let cancelled = false
    const advance = () => {
      if (cancelled) return
      const prevX = idx === 0 ? foxVisualPos.current.x : steps[idx - 1].x
      setFoxFlipped(steps[idx].x < prevX)
      setFoxPos(steps[idx])
      foxVisualPos.current = steps[idx]
      idx++
      if (idx < steps.length) {
        walkTimer.current = setTimeout(advance, ms)
      } else {
        walkTimer.current = setTimeout(() => {
          walkTimer.current = undefined
          foxAtRef.current = to
          setFoxWalking(false)
          setFoxStepMs(1100)
        }, ms)
      }
    }

    walkTimer.current = setTimeout(advance, 30)
    return () => { cancelled = true; clearTimeout(walkTimer.current); walkTimer.current = undefined }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foxTarget])

  // Happy mood after completing a game
  useEffect(() => {
    if (!lit) return
    setFoxMood('happy')
    const id = setTimeout(() => setFoxMood('idle'), 2500)
    return () => clearTimeout(id)
  }, [lit])

  // --- Reward toast for newly completed activity ---
  const litActivity = lit ? ACTIVITIES.find((a) => a.game === lit) : undefined
  const [rewardDismissed, setRewardDismissed] = useState(false)
  const showReward = !!litActivity && !rewardDismissed

  // Screen fit — when region strip present, header is 122px; otherwise 70px
  const topBar = onRegion ? 122 : 70
  const screen = useScreen()
  const fit = fitForest(screen.w, screen.h, { top: topBar, bottom: view === 'world' ? NOTE : 60 })
  const W = ART.w * fit.s
  const H = ART.h * fit.s
  const viewRef = useRef<HTMLDivElement>(null)

  // Scroll to the focused location on upright screens; during finale, frame the lantern sky
  useLayoutEffect(() => {
    const el = viewRef.current
    if (!el || !fit.scroll) return
    const x = finale
      ? 0.6 // central-right forest: where the rising lanterns are
      : (() => { const loc = view !== 'world' ? LOCATIONS.find((l) => l.id === view) : LOCATIONS.find((l) => l.id === sugLoc); return loc ? loc.x / 100 : 0.44 })()
    el.scrollLeft = Math.max(0, x * W - screen.w / 2)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit.scroll, W, screen.w, view, sugLoc, finale])

  useEffect(() => () => stopSpeaking(), [])

  // --- Contextual guidance: speaks about the VISITED place/activity, not global quest ---
  const contextLine = useMemo(() => {
    if (all && view === 'world') return mode === 'explore' ? t('adventure.exploreHint') : t('adventure.thanks')
    if (all) return t('adventure.thanks')
    if (selectedActivity) {
      const a = ACTIVITIES.find((act) => act.game === selectedActivity)
      if (a) return t(lineKey(a))
    }
    if (view !== 'world') {
      const next = nextAtLocation(chapter, view)
      if (next) return t(lineKey(next))
      return t('adventure.locationDone')
    }
    if (chapter.completed.length === 0) return t('adventure.intro')
    if (mode === 'explore') return t('adventure.exploreHint')
    if (suggested) return t(lineKey(suggested))
    return ''
  }, [all, selectedActivity, view, chapter, suggested, t, mode])

  const listen = useCallback(() => {
    sound.tap()
    stopSpeaking()
    speak(contextLine, locale)
  }, [contextLine, locale])

  // Auto-speak the reward on return from a game (respects mute via speak default force=false)
  useEffect(() => {
    if (!litActivity) return
    const reward = t(rewardKey(litActivity))
    speak(reward, locale)
  }, [litActivity, locale, t])

  const openLocation = useCallback((loc: LocationId, autoSelect?: boolean) => {
    sound.tap()
    // The place already on screen: nothing changes, the chosen activity and any reward stay as they are.
    if (loc === view && autoSelect === undefined) return
    stopSpeaking()
    // A reward belongs to the place where it was earned: moving on retires it, so it never shows elsewhere.
    if (litActivity && litActivity.location !== loc) setRewardDismissed(true)
    setViewRaw(loc)
    // In quest mode (or when explicitly requested), auto-select the next incomplete activity
    const shouldAutoSelect = autoSelect ?? mode === 'quest'
    const nextAct = shouldAutoSelect ? nextAtLocation(chapter, loc) : null
    const act = nextAct?.game ?? null
    setSelectedActivityRaw(act)
    persistNav(nav.current.mode, loc, act)
  }, [mode, chapter, persistNav, view, litActivity])

  const backToWorld = useCallback(() => {
    sound.tap()
    setView('world')
  }, [setView])

  const playActivity = useCallback((a: Activity) => {
    sound.tap()
    stopSpeaking()
    // Persist which location and activity we're at so returning restores them
    persistNav(nav.current.mode, a.location, a.game)
    onPlay(a.game)
  }, [persistNav, onPlay])

  // --- Festival finale with focus trap and Escape ---
  const finaleRef = useRef<HTMLDivElement>(null)

  const closeFinale = useCallback(() => {
    sound.tap()
    const seen = { ...chapter, finaleSeen: true }
    saveChapter(seen)
    setChapter(seen)
    setFinale(false)
    // Land on the world with all choices available
    setViewRaw('world')
    setSelectedActivityRaw(null)
    persistNav(nav.current.mode, null, null)
  }, [chapter, persistNav])

  useEffect(() => {
    if (!finale) return
    sound.win()
    // Speak the finale line after any pending reward has finished (queued by speak())
    speak(t('adventure.finaleText'), locale)
    const el = finaleRef.current
    if (!el) return
    const focusable = () => el.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])')
    const trap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { closeFinale(); return }
      if (e.key !== 'Tab') return
      const nodes = focusable()
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    // Make background content siblings INSIDE .adv inert, not body children
    const advRoot = el.closest('.adv')
    const saved: [Element, string | null][] = []
    if (advRoot) {
      for (const child of Array.from(advRoot.children)) {
        if (child === el || child.contains(el)) continue
        saved.push([child, child.getAttribute('inert')])
        child.setAttribute('inert', '')
      }
    }
    el.addEventListener('keydown', trap)
    const btn = el.querySelector<HTMLElement>('button[autofocus], button')
    btn?.focus()
    return () => {
      el.removeEventListener('keydown', trap)
      for (const [child, prev] of saved) {
        if (prev === null) child.removeAttribute('inert')
        else child.setAttribute('inert', prev)
      }
    }
  }, [finale, closeFinale, t, locale])

  const pin = Math.round(Math.max(48, Math.min(72, W * 0.05)))
  const worldStyle: CSSProperties = { width: W, height: H, left: fit.scroll ? 0 : fit.x, top: fit.y, '--pin': `${pin}px` } as CSSProperties
  const edges = [
    fit.y > 0.5 && 'adv-fade-top',
    fit.y + H < screen.h - 0.5 && 'adv-fade-bottom',
    !fit.scroll && fit.x > 0.5 && 'adv-fade-left',
    !fit.scroll && fit.x + W < screen.w - 0.5 && 'adv-fade-right',
  ].filter(Boolean)

  return (
    <div className={`adv ${fit.upright ? 'adv-tall' : 'adv-wide'}${all ? ' adv-all' : ''}`}>
      <img className="adv-backdrop" src={forest} alt="" draggable={false} />

      {/* World overview: painted forest with five location pins */}
      {view === 'world' && (
        <div className={`adv-view${fit.scroll ? ' adv-scroll' : ''}`} ref={viewRef}>
          <div className={`adv-world ${edges.join(' ')}`} style={worldStyle}>
            <img className="adv-art" src={forest} alt="" draggable={false} />
            <ForestLights chapter={chapter} lit={lit} suggestedLoc={finale ? undefined : sugLoc} />
            {/* Fox guide on the world map */}
            <FoxGuide
              x={foxPos.x}
              y={foxPos.y}
              h={foxPos.h}
              flipped={foxFlipped}
              walking={foxWalking}
              mood={foxMood}
              stepMs={foxStepMs}
              onClick={listen}
              label={t('adventure.foxSays', { line: contextLine })}
            />
            {/* Five location pins */}
            {LOCATIONS.map((loc) => {
              const prog = locationProgress(chapter, loc.id)
              const complete = locationComplete(chapter, loc.id)
              const isSuggested = loc.id === sugLoc && !all
              return (
                <button
                  key={loc.id}
                  className={`adv-loc-pin${isSuggested ? ' adv-loc-suggested' : ''}${complete ? ' adv-loc-complete' : ''}`}
                  style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                  onClick={() => openLocation(loc.id)}
                  aria-label={`${t(locKey(loc.id))} (${prog}/4)${complete ? `, ${t('adventure.locationDone')}` : ''}`}
                  title={t(locKey(loc.id))}
                >
                  <span className="adv-loc-disc">
                    <LocationPicto loc={loc.id} />
                    {complete && <CheckMark />}
                  </span>
                  <span className="adv-loc-pips" aria-hidden>
                    {[0, 1, 2, 3].map((i) => (
                      <ProgressPip key={i} on={i < prog} />
                    ))}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Location visit: painted close-up with four activity props */}
      {view !== 'world' && !finale && (
        <LocationVisit
          key={view}
          location={view}
          chapter={chapter}
          locale={locale}
          t={t}
          mode={mode}
          selectedActivity={selectedActivity}
          onSelect={selectActivity}
          onPlay={playActivity}
          lit={lit}
          showReward={showReward}
          topBar={topBar}
          onDismissReward={() => {
            setRewardDismissed(true)
            if (mode === 'quest') {
              const nextHere = nextAtLocation(chapter, view as LocationId)
              if (nextHere) {
                selectActivity(nextHere.game)
              } else {
                // Location complete — go back to world to show next-place guidance
                backToWorld()
              }
            } else {
              selectActivity(null)
            }
          }}
          screen={screen}
          onPlace={(loc) => openLocation(loc)}
          onAllGames={() => setChooserOpen(true)}
        />
      )}

      {/* Top bar */}
      <div className="adv-top">
        {view === 'world' ? (
          <button className="adv-book wm-tool" onClick={() => (sound.tap(), onBook())} aria-label={t('adventure.backToBook')} title={t('adventure.backToBook')}>
            <svg viewBox="0 0 24 24" aria-hidden focusable="false"><path d="M15 5 L8 12 L15 19" /></svg>
          </button>
        ) : (
          <button className="adv-book wm-tool" onClick={backToWorld} aria-label={t('adventure.backToForest')} title={t('adventure.backToForest')}>
            <svg viewBox="0 0 24 24" aria-hidden focusable="false"><path d="M15 5 L8 12 L15 19" /></svg>
          </button>
        )}
        <div className="adv-progress-pill" role="img" aria-label={t('adventure.progress', { n: chapter.completed.length, total: ACTIVITIES.length })}>
          <span className="adv-progress-num">{chapter.completed.length}</span>
          <span className="adv-progress-sep">/</span>
          <span className="adv-progress-num">{ACTIVITIES.length}</span>
          <span className="adv-progress-bar-wrap" aria-hidden>
            <span className="adv-progress-bar-fill" style={{ width: `${(chapter.completed.length / ACTIVITIES.length) * 100}%` }} />
          </span>
        </div>
        <Tools onLocale={onLocale} compact={compact} />
      </div>

      {/* Region strip: separate row below top bar, only when second region is available */}
      {onRegion && (
        <div className="adv-region-strip">
          <div className="ev-region-tabs" role="group">
            <button className="ev-region-btn ev-region-active" aria-current="true" disabled>
              {t('explore.switchForest')}
            </button>
            <button className="ev-region-btn" onClick={() => { sound.tap(); onRegion('valley') }}>
              {t('explore.switchValley')}
            </button>
          </div>
        </div>
      )}

      {/* World view: note with quest/explore mode + current suggestion */}
      {view === 'world' && !finale && (
        <div className="adv-note" role="status">
          <div className="adv-mode-tabs" role="group">
            <button className={`adv-mode-tab${mode === 'quest' ? ' active' : ''}`} aria-pressed={mode === 'quest'} onClick={() => setMode('quest')}>{t('adventure.quest')}</button>
            <button className={`adv-mode-tab${mode === 'explore' ? ' active' : ''}`} aria-pressed={mode === 'explore'} onClick={() => setMode('explore')}>{t('adventure.explore')}</button>
          </div>
          <p className="adv-line">{contextLine}</p>
          <div className="adv-note-actions">
            <button className="adv-listen" onClick={listen} aria-label={t('adventure.listen')} title={t('adventure.listen')}>
              <svg viewBox="0 0 24 24" aria-hidden focusable="false">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                <path className="adv-wave" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" />
              </svg>
            </button>
            {mode === 'quest' && suggested && (
              <>
                <button className="adv-go" onClick={() => openLocation(suggested.location)}>
                  <span className="adv-go-disc" aria-hidden>
                    <LocationPicto loc={suggested.location} />
                  </span>
                  {t(`adventure.goTo.${suggested.location}` as any)}
                </button>
                <button className="adv-all-games-link" onClick={() => setChooserOpen(true)}>
                  {t('adventure.allGames')}
                </button>
              </>
            )}
            {mode === 'explore' && (
              <button className="adv-go" onClick={() => setChooserOpen(true)}>
                {t('adventure.explore')}
              </button>
            )}
            {mode === 'quest' && !suggested && all && (
              <button className="adv-go" onClick={() => setChooserOpen(true)}>
                {t('adventure.explore')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation strip: compact 5-place strip above the note on world view */}
      {view === 'world' && !finale && (
        <PlaceStrip chapter={chapter} t={t} current={null} suggested={all ? null : sugLoc} onPick={(loc) => openLocation(loc)} />
      )}

      {/* All-games chooser: grouped by location */}
      {chooserOpen && <GameChooser chapter={chapter} locale={locale} t={t} onSelect={(a) => { setChooserOpen(false); openLocation(a.location, true); selectActivity(a.game) }} onClose={() => setChooserOpen(false)} />}

      {/* Festival finale: lantern-release sequence over the decorated world */}
      {finale && (
        <div className="adv-finale" ref={finaleRef} role="dialog" aria-modal="true" aria-labelledby="adv-finale-title">
          {/* The world painting and lights remain visible underneath */}
          <div className="adv-finale-surface">
            <h2 id="adv-finale-title">{t('adventure.finaleTitle')}</h2>
            <p>{t('adventure.finaleText')}</p>
            <div className="adv-finale-actions">
              <button className="adv-go" onClick={closeFinale} autoFocus>
                {t('adventure.lookAround')}
              </button>
              <button className="scene-link adv-finale-skip" onClick={closeFinale}>
                {t('adventure.skipCelebration')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Celebration replay after finale is dismissed */}
      {all && chapter.finaleSeen && !finale && view === 'world' && (
        <button className="adv-celebration-replay" onClick={() => setFinale(true)} aria-label={t('adventure.celebrationReplay')}>
          <svg viewBox="0 0 24 24" aria-hidden focusable="false"><path d="M12 3c-3 2.5-3.4 5.5 0 10 3.4-4.5 3-7.5 0-10z" fill="var(--adv-gold)" /><path d="M12 13v5" stroke="var(--adv-gold)" strokeWidth="2" strokeLinecap="round" fill="none" /></svg>
        </button>
      )}
    </div>
  )
}

// --- The five places: on the world view and inside every visit, to go straight from one place to another ---

function PlaceStrip({
  chapter,
  t,
  current,
  suggested,
  onPick,
  inline = false,
}: {
  chapter: Chapter
  t: ReturnType<typeof useT>
  current: LocationId | null
  suggested: LocationId | null
  onPick: (loc: LocationId) => void
  inline?: boolean
}) {
  return (
    <nav className={`adv-nav-strip${inline ? ' adv-nav-inline' : ''}`} aria-label={t('adventure.allActivities')}>
      {LOCATIONS.map((loc) => {
        const prog = locationProgress(chapter, loc.id)
        const complete = locationComplete(chapter, loc.id)
        const here = loc.id === current
        return (
          <button
            key={loc.id}
            className={`adv-nav-btn${complete ? ' complete' : ''}${loc.id === suggested ? ' suggested' : ''}${here ? ' current' : ''}`}
            onClick={() => onPick(loc.id)}
            aria-current={here ? 'location' : undefined}
            aria-label={`${t(locKey(loc.id))} (${t('adventure.prepCount', { n: prog })})`}
            title={t(locKey(loc.id))}
          >
            <span className="adv-nav-disc"><LocationPicto loc={loc.id} /></span>
            <span className="adv-nav-pips" aria-hidden>{[0, 1, 2, 3].map((i) => <ProgressPip key={i} on={i < prog} />)}</span>
          </button>
        )
      })}
    </nav>
  )
}

// --- Location visit: a painted close-up with activity prop hotspots ---

function LocationVisit({
  location,
  chapter,
  locale,
  t,
  mode,
  selectedActivity,
  onSelect,
  onPlay,
  lit,
  showReward,
  topBar = 70,
  onDismissReward,
  screen,
  onPlace,
  onAllGames,
}: {
  location: LocationId
  chapter: Chapter
  locale: Locale
  t: ReturnType<typeof useT>
  mode: NavMode
  selectedActivity: string | null
  onSelect: (game: string | null) => void
  onPlay: (a: Activity) => void
  lit: string | null
  showReward: boolean
  /** Height of the top header in px; 70 by default, 122 when region strip present. */
  topBar?: number
  onDismissReward: () => void
  screen: { w: number; h: number }
  onPlace: (loc: LocationId) => void
  onAllGames: () => void
}) {
  const activities = activitiesAt(location)
  const prog = locationProgress(chapter, location)
  const complete = locationComplete(chapter, location)
  const next = nextAtLocation(chapter, location)
  const locName = t(locKey(location))
  const bgImage = LOCATION_IMAGES[location]
  const litActivity = lit ? activities.find((a) => a.game === lit) : undefined
  // Only a reward earned HERE holds back this place's request; one from another place never does.
  const rewardHere = showReward && !!litActivity

  // If a selected activity exists, show its request parchment
  const selAct = selectedActivity ? activities.find((a) => a.game === selectedActivity) : null

  // The parchments sit just above the bottom bar, whose height changes with the screen and the language.
  const visitRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [barH, setBarH] = useState(0)
  useLayoutEffect(() => {
    const bar = barRef.current
    const box = visitRef.current
    if (!bar || !box) return
    const set = () => {
      const h = Math.round(bar.getBoundingClientRect().height)
      box.style.setProperty('--bar-h', `${h}px`)
      setBarH(h)
    }
    set()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(set)
    ro.observe(bar)
    return () => ro.disconnect()
  }, [])

  // --- Bounded 4:3 painting stage so markers align with the actual painting ---
  // An upright phone shows the painting at the full height between the top bar and the bottom bar, wider than the
  // screen: it slides sideways, and follows the chosen activity, so no space is left empty and nothing is too small.
  const upright = screen.h > screen.w * 1.05
  const stage = upright ? fitVisitUpright(screen.w, screen.h, topBar, barH) : fitVisit(screen.w, screen.h, topBar, barH)
  const panRef = useRef<HTMLDivElement>(null)
  const focusGame = selectedActivity ?? next?.game ?? null
  useLayoutEffect(() => {
    const pan = panRef.current
    if (!pan || !upright) return
    const anchor = focusGame ? ACTIVITY_ANCHORS[focusGame] : undefined
    // Fox feet only when actually selected (fox walks there); otherwise fox is at scene default
    const foxX = selectedActivity ? ACTIVITY_FOX_FEET[selectedActivity]?.x : sceneDefault.x
    // Frame both the prop marker and the fox's actual position so neither is clipped
    const x = anchor && foxX != null ? (anchor.x + foxX) / 200 : anchor ? anchor.x / 100 : 0.5
    const left = Math.max(0, Math.min(stage.w - screen.w, x * stage.w - screen.w / 2))
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (typeof pan.scrollTo === 'function') pan.scrollTo({ left, behavior: reduced || !pan.dataset.ready ? 'auto' : 'smooth' })
    else pan.scrollLeft = left
    pan.dataset.ready = '1'
  }, [upright, focusGame, selectedActivity, stage.w, screen.w])

  // --- Fox walks between ground-contact positions via the scene path graph ---
  const sceneDefault = SCENE_FOX_DEFAULT[location]
  const initFeet = selectedActivity ? ACTIVITY_FOX_FEET[selectedActivity] : null
  const foxPosRef = useRef({ x: initFeet?.x ?? sceneDefault.x, y: initFeet?.y ?? sceneDefault.y, h: initFeet?.h ?? sceneDefault.h })
  const [foxPos, setFoxPos] = useState(foxPosRef.current)
  const [foxWalking, setFoxWalking] = useState(false)
  const [foxFlipped, setFoxFlipped] = useState(false)
  const [foxStepMs, setFoxStepMs] = useState(450)
  const foxTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // Track the previous selectedActivity for graph routing (from→to)
  const prevActivityRef = useRef<string | null>(selectedActivity)

  // Read the fox's current rendered position (mid-transition) from the DOM
  const readRenderedPos = useCallback(() => {
    const el = visitRef.current?.querySelector('.adv-guide-anchor') as HTMLElement | null
    if (!el) return foxPosRef.current
    const style = getComputedStyle(el)
    const left = parseFloat(style.left)
    const top = parseFloat(style.top)
    const h = parseFloat(style.height)
    const parent = el.parentElement
    if (!parent || !parent.offsetWidth || !parent.offsetHeight) return foxPosRef.current
    return { x: (left / parent.offsetWidth) * 100, y: (top / parent.offsetHeight) * 100, h: (h / parent.offsetHeight) * 100 }
  }, [])

  // Scroll the upright-phone pan container to follow the fox during walking
  const panToFox = useCallback((fx: number) => {
    const pan = panRef.current
    if (!pan || !upright) return
    const left = Math.max(0, Math.min(stage.w - screen.w, (fx / 100) * stage.w - screen.w / 2))
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (typeof pan.scrollTo === 'function') pan.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' })
    else pan.scrollLeft = left
  }, [upright, stage.w, screen.w])

  useEffect(() => {
    const feet = selectedActivity ? ACTIVITY_FOX_FEET[selectedActivity] : null
    const target = feet ?? sceneDefault
    const fromAct = prevActivityRef.current
    prevActivityRef.current = selectedActivity

    // Always cancel in-flight walk first
    const wasWalking = foxTimer.current !== undefined
    clearTimeout(foxTimer.current)
    foxTimer.current = undefined

    // Read actual rendered position (may differ from ref if mid-transition)
    const cur = wasWalking ? readRenderedPos() : foxPosRef.current
    foxPosRef.current = { x: cur.x, y: cur.y, h: cur.h }

    if (target.x === cur.x && target.y === cur.y) {
      // Already there — compute arrival facing toward prop
      const propAnchor = selectedActivity ? ACTIVITY_ANCHORS[selectedActivity] : null
      if (propAnchor) setFoxFlipped(propAnchor.x < target.x)
      setFoxPos({ x: cur.x, y: cur.y, h: target.h })
      setFoxWalking(false)
      return
    }

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

    if (reduced) {
      const propAnchor = selectedActivity ? ACTIVITY_ANCHORS[selectedActivity] : null
      setFoxFlipped(propAnchor ? propAnchor.x < target.x : target.x < cur.x)
      foxPosRef.current = { x: target.x, y: target.y, h: target.h }
      setFoxPos(foxPosRef.current)
      setFoxWalking(false)
      return
    }

    // Compute route through scene graph
    const steps = sceneRoute(location, fromAct, selectedActivity, cur)
    if (steps.length === 0) {
      setFoxWalking(false)
      return
    }

    // Distance-aware timing: ~1.5–3s total, 150–350ms per step
    const totalMs = Math.max(1500, Math.min(3000, steps.length * 250))
    const ms = Math.max(150, Math.min(350, Math.floor(totalMs / steps.length)))
    setFoxStepMs(ms)
    setFoxWalking(true)

    let idx = 0
    let cancelled = false
    const advance = () => {
      if (cancelled) return
      const prevX = idx === 0 ? foxPosRef.current.x : steps[idx - 1].x
      const isLast = idx === steps.length - 1
      // During travel, face the direction of movement; on arrival, face the selected prop
      if (isLast) {
        const propAnchor = selectedActivity ? ACTIVITY_ANCHORS[selectedActivity] : null
        setFoxFlipped(propAnchor ? propAnchor.x < steps[idx].x : steps[idx].x < prevX)
      } else {
        setFoxFlipped(steps[idx].x < prevX)
      }
      const pos = { x: steps[idx].x, y: steps[idx].y, h: steps[idx].h }
      setFoxPos(pos)
      foxPosRef.current = pos
      // Camera follows the fox during the journey
      panToFox(pos.x)
      idx++
      if (idx < steps.length) {
        foxTimer.current = setTimeout(advance, ms)
      } else {
        foxTimer.current = setTimeout(() => {
          foxTimer.current = undefined
          setFoxWalking(false)
          setFoxStepMs(450)
        }, ms)
      }
    }

    foxTimer.current = setTimeout(advance, 30)
    return () => { cancelled = true; clearTimeout(foxTimer.current); foxTimer.current = undefined }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedActivity])

  return (
    <div className="adv-visit" role="region" aria-label={locName} ref={visitRef} style={{ '--top-bar': `${topBar}px` } as React.CSSProperties}>
      {/* Blurred backdrop fills the dark area around the painting on portrait screens */}
      <img className="adv-visit-blur" src={bgImage} alt="" draggable={false} />

      {/* Bounded 4:3 painting stage — image, markers, and fox share the same coordinate space */}
      <div className={upright ? 'adv-visit-pan' : 'adv-visit-frame'} ref={panRef} style={upright ? { top: stage.y, height: stage.h } : undefined}>
      <div className="adv-visit-stage" style={{ width: stage.w, height: stage.h, left: stage.x, top: upright ? 0 : stage.y }}>
        <img className="adv-visit-bg" src={bgImage} alt="" draggable={false} />

        {/* Earned activity decoration overlays (SVGs from Codex, 1448×1086 canvases) */}
        {activities.map((a) => {
          const done = isCompleted(chapter, a.game)
          const url = prepArt[a.game]
          if (!done || !url) return null
          const justDone = rewardHere && lit === a.game
          return (
            <img
              key={`overlay-${a.game}`}
              className={`adv-visit-overlay${justDone ? ' adv-visit-overlay-new' : ''}`}
              src={url}
              alt=""
              draggable={false}
            />
          )
        })}
        {/* Location-complete garland when all 4 done */}
        {complete && prepArt[`${location}-complete`] && (
          <img
            className="adv-visit-overlay"
            src={prepArt[`${location}-complete`]}
            alt=""
            draggable={false}
          />
        )}

        {/* Restrained ambient life: location-specific */}
        <LocationAmbient location={location} />

        {/* Activity prop markers on the painting */}
        {activities.map((a) => {
          const anchor = ACTIVITY_ANCHORS[a.game]
          if (!anchor) return null
          const done = isCompleted(chapter, a.game)
          const isSuggested = next?.game === a.game && mode === 'quest'
          const justDone = rewardHere && lit === a.game
          const game = gameById(a.game)
          const title = game ? makeGameT(game.strings, locale)('title') : a.game
          return (
            <button
              key={a.game}
              className={`adv-prop${done ? ' adv-prop-done' : ''}${isSuggested ? ' adv-prop-suggested' : ''}${justDone ? ' adv-prop-fresh' : ''}${selectedActivity === a.game ? ' adv-prop-selected' : ''}`}
              style={{ left: `${anchor.x}%`, top: `${anchor.y}%` }}
              onClick={() => onSelect(selectedActivity === a.game ? null : a.game)}
              aria-label={`${t(storyKey(a))} (${title})${done ? `, ${t('adventure.doneMark')}` : ''}`}
              title={title}
            >
              <span className="adv-prop-disc">
                {game && <Icon icon={game.meta.icon} />}
                {done && <CheckMark />}
              </span>
            </button>
          )
        })}

        {/* Fox guide — walks between ground-contact positions with depth-aware scale */}
        <FoxGuide
          x={foxPos.x}
          y={foxPos.y}
          h={foxPos.h}
          flipped={foxFlipped}
          walking={foxWalking}
          mood={litActivity ? 'happy' : 'idle'}
          stepMs={foxStepMs}
          onClick={() => {
            sound.tap()
            stopSpeaking()
            const line = selAct ? t(lineKey(selAct)) : next ? t(lineKey(next)) : t('adventure.locationDone')
            speak(line, locale)
          }}
          label={t('adventure.foxSays', { line: selAct ? t(lineKey(selAct)) : next ? t(lineKey(next)) : t('adventure.locationDone') })}
        />
      </div>
      </div>

      {/* Reward toast for newly completed activity */}
      {rewardHere && litActivity && (
        <div className="adv-reward" role="alert">
          <p className="adv-reward-text">{t(rewardKey(litActivity))}</p>
          <button className="adv-reward-ok" onClick={onDismissReward}>
            {mode === 'quest' && next ? t('adventure.nextTask') : mode === 'quest' && !next && !complete ? t('adventure.lookAround') : mode === 'quest' && complete ? t('adventure.nextPlace') : t('adventure.lookAround')}
          </button>
        </div>
      )}

      {/* Activity request parchment (when a prop is selected). During walking, stay in the lower safe region
         so the bridge/fox journey is visible; Play remains clickable throughout. */}
      {selAct && !rewardHere && (
        <div className={`adv-request${!foxWalking && upright && (ACTIVITY_ANCHORS[selAct.game]?.y ?? 0) > 50 ? ' adv-request-top' : ''}`} role="status">
          <p className="adv-request-line">{t(lineKey(selAct))}</p>
          <div className="adv-request-actions">
            <button className="adv-listen adv-request-listen" onClick={() => { sound.tap(); stopSpeaking(); speak(t(lineKey(selAct)), locale) }} aria-label={t('adventure.listen')} title={t('adventure.listen')}>
              <svg viewBox="0 0 24 24" aria-hidden focusable="false">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                <path className="adv-wave" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" />
              </svg>
            </button>
            <button className="adv-go adv-request-play" onClick={() => onPlay(selAct)}>
              {isCompleted(chapter, selAct.game) ? t('adventure.playAgain') : t('adventure.play')}
            </button>
          </div>
        </div>
      )}

      {/* Completed-place guidance: quest mode, nothing selected, all 4 done here */}
      {!selAct && !rewardHere && complete && mode === 'quest' && (() => {
        const globalNext = nextSuggested(chapter)
        const nextLoc = globalNext && globalNext.location !== location ? globalNext.location : null
        return (
          <div className="adv-request" role="status">
            <p className="adv-request-line">{t('adventure.placeReady')}</p>
            {nextLoc && (
              <div className="adv-request-actions">
                <button className="adv-go" onClick={() => onPlace(nextLoc)}>{t('adventure.nextPlace')}</button>
              </div>
            )}
          </div>
        )
      })()}

      {/* Bottom bar: the five places (go straight to another one), all games, then this place's activities */}
      <div className="adv-visit-bar" ref={barRef}>
        <div className="adv-visit-places">
          <PlaceStrip chapter={chapter} t={t} current={location} suggested={null} onPick={onPlace} inline />
          <button className="adv-visit-all" onClick={() => { sound.tap(); onAllGames() }} aria-label={t('adventure.allGames')} title={t('adventure.allGames')}>
            <svg viewBox="0 0 24 24" aria-hidden focusable="false">
              <rect x="4" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" />
              <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" />
            </svg>
            <span className="adv-visit-all-label">{t('adventure.allGames')}</span>
          </button>
        </div>
        <div className="adv-visit-head">
          <span className="adv-location-icon"><LocationPicto loc={location} /></span>
          <h2 className="adv-location-name">{locName}</h2>
          <span className="adv-location-prog">{complete ? t('adventure.locationDone') : `${prog}/4`}</span>
        </div>
        <div className="adv-visit-activities">
          {activities.map((a) => {
            const done = isCompleted(chapter, a.game)
            const isSuggested = next?.game === a.game && mode === 'quest'
            const game = gameById(a.game)
            const title = game ? makeGameT(game.strings, locale)('title') : a.game
            return (
              <button
                key={a.game}
                className={`adv-visit-act${done ? ' done' : ''}${isSuggested ? ' suggested' : ''}${selectedActivity === a.game ? ' selected' : ''}`}
                onClick={() => { onSelect(a.game); sound.tap() }}
                aria-label={`${t(storyKey(a))} (${title})${done ? `, ${t('adventure.doneMark')}` : ''}`}
              >
                <span className="adv-visit-act-icon">{game && <Icon icon={game.meta.icon} />}</span>
                <span className="adv-visit-act-title">{title}</span>
                {done && <span className="adv-visit-act-check" aria-hidden>&#10003;</span>}
                {isSuggested && !done && <span className="adv-visit-act-star" aria-hidden>&#9733;</span>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// --- Restrained location-specific ambient life: a few fireflies/leaves, pond shimmer ---

const LOCATION_AMBIENT: Record<LocationId, React.ReactNode> = {
  village: (
    <>
      {[{ x: 25, y: 30, d: 11 }, { x: 72, y: 45, d: 14 }, { x: 55, y: 20, d: 16 }].map((f, i) => (
        <span key={i} className="adv-ambient-firefly" style={{ left: `${f.x}%`, top: `${f.y}%`, animationDuration: `${f.d}s`, animationDelay: `${-i * 2.1}s` }} />
      ))}
      {[{ x: 15, y: 10, c: '#c47a3a' }, { x: 80, y: 15, c: '#d4944e' }].map((l, i) => (
        <span key={i} className="adv-ambient-leaf" style={{ left: `${l.x}%`, top: `${l.y}%`, background: l.c, animationDelay: `${-i * 5}s` }} />
      ))}
    </>
  ),
  market: (
    <>
      {[{ x: 35, y: 25, d: 13 }, { x: 65, y: 50, d: 15 }].map((f, i) => (
        <span key={i} className="adv-ambient-firefly" style={{ left: `${f.x}%`, top: `${f.y}%`, animationDuration: `${f.d}s`, animationDelay: `${-i * 3}s` }} />
      ))}
      {[{ x: 10, y: 8, c: '#d9a060' }, { x: 90, y: 12, c: '#b8703c' }].map((l, i) => (
        <span key={i} className="adv-ambient-leaf" style={{ left: `${l.x}%`, top: `${l.y}%`, background: l.c, animationDelay: `${-i * 4}s` }} />
      ))}
    </>
  ),
  meadow: (
    <>
      {[{ x: 20, y: 35, d: 12 }, { x: 50, y: 20, d: 16 }, { x: 75, y: 55, d: 14 }].map((f, i) => (
        <span key={i} className="adv-ambient-firefly" style={{ left: `${f.x}%`, top: `${f.y}%`, animationDuration: `${f.d}s`, animationDelay: `${-i * 2.5}s` }} />
      ))}
    </>
  ),
  river: (
    <>
      {[{ x: 30, y: 40, d: 13 }, { x: 60, y: 30, d: 15 }].map((f, i) => (
        <span key={i} className="adv-ambient-firefly" style={{ left: `${f.x}%`, top: `${f.y}%`, animationDuration: `${f.d}s`, animationDelay: `${-i * 3}s` }} />
      ))}
      {/* Pond shimmer */}
      {[{ x: 25, y: 72 }, { x: 35, y: 75 }, { x: 45, y: 73 }].map((s, i) => (
        <span key={i} className="adv-ambient-shimmer" style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${-i * 1.2}s` }} />
      ))}
    </>
  ),
  hill: (
    <>
      {[{ x: 40, y: 25, d: 11 }, { x: 70, y: 40, d: 17 }, { x: 25, y: 55, d: 14 }].map((f, i) => (
        <span key={i} className="adv-ambient-firefly" style={{ left: `${f.x}%`, top: `${f.y}%`, animationDuration: `${f.d}s`, animationDelay: `${-i * 2.8}s` }} />
      ))}
    </>
  ),
}

function LocationAmbient({ location }: { location: LocationId }) {
  return <div className="adv-visit-ambient" aria-hidden>{LOCATION_AMBIENT[location]}</div>
}

// --- All-games chooser: grouped by location, one-step selection ---

function GameChooser({
  chapter,
  locale,
  t,
  onSelect,
  onClose,
}: {
  chapter: Chapter
  locale: Locale
  t: ReturnType<typeof useT>
  onSelect: (a: Activity) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const prevFocusRef = useRef<Element | null>(null)

  useEffect(() => {
    prevFocusRef.current = document.activeElement
    const el = ref.current
    if (!el) return

    // Focus trap + Escape
    const focusable = () => el.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])')
    const trap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return }
      if (e.key !== 'Tab') return
      const nodes = focusable()
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }

    // Make siblings inside .adv inert
    const advRoot = el.closest('.adv')
    const saved: [Element, string | null][] = []
    if (advRoot) {
      for (const child of Array.from(advRoot.children)) {
        if (child === el || child.contains(el)) continue
        saved.push([child, child.getAttribute('inert')])
        child.setAttribute('inert', '')
      }
    }

    el.addEventListener('keydown', trap)
    const close = el.querySelector<HTMLElement>('.adv-chooser-close')
    close?.focus()

    return () => {
      el.removeEventListener('keydown', trap)
      for (const [child, prev] of saved) {
        if (prev === null) child.removeAttribute('inert')
        else child.setAttribute('inert', prev)
      }
      if (prevFocusRef.current instanceof HTMLElement) prevFocusRef.current.focus()
    }
  }, [onClose])

  return (
    <div className="adv-chooser-overlay" ref={ref} role="dialog" aria-modal="true" aria-label={t('adventure.allGames')}>
      <div className="adv-chooser">
        <div className="adv-chooser-header">
          <h2 className="adv-chooser-title">{t('adventure.allGames')}</h2>
          <button className="adv-chooser-close wm-tool" onClick={onClose} aria-label={t('adventure.closeChooser')}>
            <svg viewBox="0 0 24 24" aria-hidden focusable="false"><path d="M6 6l12 12M18 6l-12 12" /></svg>
          </button>
        </div>
        <div className="adv-chooser-scroll">
          {LOCATIONS.map((loc) => {
            const activities = activitiesAt(loc.id)
            const prog = locationProgress(chapter, loc.id)
            return (
              <div key={loc.id} className="adv-chooser-group">
                <div className="adv-chooser-loc">
                  <span className="adv-nav-disc"><LocationPicto loc={loc.id} /></span>
                  <span className="adv-chooser-loc-name">{t(locKey(loc.id))}</span>
                  <span className="adv-chooser-loc-prog">{prog}/4</span>
                </div>
                <div className="adv-chooser-games">
                  {activities.map((a) => {
                    const done = isCompleted(chapter, a.game)
                    const game = gameById(a.game)
                    const title = game ? makeGameT(game.strings, locale)('title') : a.game
                    return (
                      <button key={a.game} className={`adv-chooser-game${done ? ' done' : ''}`} onClick={() => onSelect(a)}>
                        <span className="adv-chooser-game-icon">{game && <Icon icon={game.meta.icon} />}</span>
                        <span className="adv-chooser-game-title">{title}</span>
                        {done && <span className="adv-chooser-game-check" aria-hidden>&#10003;</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

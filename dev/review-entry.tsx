/**
 * DEV-ONLY isolated review harness for the Lantern World adventure.
 * Renders the actual AdventureMap with injected in-memory fixtures.
 * No localStorage writes — uses a genuine in-memory storage adapter
 * via chapter's _setStorageForReview. No analytics. No game launches.
 * Reloading resets the fixture. Guard: never included in production build.
 */
import { StrictMode, useState, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import { LocaleContext, type Locale } from '../src/i18n'
import { AdventureMap } from '../src/shell/adventure/AdventureMap'
import {
  ACTIVITIES,
  _resetForTest,
  _setStorageForReview,
  recordMission,
  saveChapter,
  saveNav,
  type Chapter,
  type NavState,
} from '../src/shell/adventure/chapter'
import { _setMuteStorage } from '../src/kit/sound'
import '../src/fonts.css'
import '../src/styles.css'

// --- PROD guard ---
if (import.meta.env.PROD) {
  document.body.textContent = 'Review harness is DEV-ONLY.'
  throw new Error('Review harness must not run in production.')
}

// --- Genuine in-memory storage adapter (no monkey-patching) ---
const memStore = new Map<string, string>()
const reviewStorage: Pick<Storage, 'getItem' | 'setItem'> = {
  getItem: (key: string) => memStore.get(key) ?? null,
  setItem: (key: string, value: string) => { memStore.set(key, value) },
}

// --- Fixture definitions ---
type FixtureCase =
  | 'market-empty' | 'market-earned' | 'market-reward' | 'village-done'
  | 'hill-ready' | 'finale' | 'all-done'

const FIXTURES: Record<FixtureCase, { chapter: Chapter; nav?: Partial<NavState>; lit?: string }> = {
  'market-empty': {
    chapter: { completed: [], finaleSeen: false },
    nav: { mode: 'quest', location: 'market' },
  },
  'market-earned': {
    chapter: { completed: ['color-sort'], finaleSeen: false },
    nav: { mode: 'quest', location: 'market' },
  },
  'market-reward': {
    chapter: { completed: ['acorn-shop', 'color-sort', 'how-many'], finaleSeen: false },
    nav: { mode: 'quest', location: 'market', activity: 'how-many' },
    lit: 'how-many',
  },
  'village-done': {
    chapter: { completed: ['hedgehog-post', 'story-order', 'opposites', 'word-families'], finaleSeen: false },
    nav: { mode: 'quest', location: 'village' },
  },
  'hill-ready': {
    // 19 of 20 done, only firefly-night left
    chapter: {
      completed: ACTIVITIES.filter((a) => a.game !== 'firefly-night').map((a) => a.game),
      finaleSeen: false,
    },
    nav: { mode: 'quest', location: 'hill' },
  },
  'finale': {
    // Seed with location:'hill', activity:'firefly-night' to reproduce the real return context
    chapter: { completed: ACTIVITIES.map((a) => a.game), finaleSeen: false },
    nav: { mode: 'quest', location: 'hill', activity: 'firefly-night' },
  },
  'all-done': {
    chapter: { completed: ACTIVITIES.map((a) => a.game), finaleSeen: true },
  },
}

const FIXTURE_KEYS = Object.keys(FIXTURES) as FixtureCase[]

// --- Parse URL params ---
function getParams() {
  const params = new URLSearchParams(window.location.search)
  const fixCase = (params.get('case') ?? 'market-empty') as FixtureCase
  const locale = (params.get('locale') ?? 'en') as Locale
  const controls = params.get('controls') === '1'
  return { fixCase: fixCase in FIXTURES ? fixCase : 'market-empty' as FixtureCase, locale, controls }
}

// --- Apply fixture synchronously before mount ---
function applyFixture(fixCase: FixtureCase) {
  _resetForTest()
  memStore.clear()
  // Install the in-memory adapter so all chapter/nav/mute reads and writes go here
  _setStorageForReview(reviewStorage)
  _setMuteStorage(reviewStorage)

  const fix = FIXTURES[fixCase]

  if (fix.lit) {
    // Seed chapter WITHOUT the lit game, then synchronously recordMission it.
    // recordMission calls loadChapter → completeActivity → saveChapter → sets justLit.
    // All synchronous, no async race, no StrictMode double-init issue.
    const withoutLit = { ...fix.chapter, completed: fix.chapter.completed.filter((g) => g !== fix.lit) }
    saveChapter(withoutLit)
    if (fix.nav) {
      saveNav({
        mode: fix.nav.mode ?? 'quest',
        location: fix.nav.location ?? null,
        activity: fix.nav.activity ?? null,
      })
    }
    recordMission(fix.lit)
  } else {
    saveChapter(fix.chapter)
    if (fix.nav) {
      saveNav({
        mode: fix.nav.mode ?? 'quest',
        location: fix.nav.location ?? null,
        activity: fix.nav.activity ?? null,
      })
    }
  }
}

// --- Review app ---
function ReviewApp() {
  const [params, setParams] = useState(getParams)
  const [key, setKey] = useState(0)
  const [showControls, setShowControls] = useState(params.controls)

  const switchCase = useCallback((c: FixtureCase) => {
    const url = new URL(window.location.href)
    url.searchParams.set('case', c)
    window.history.replaceState({}, '', url.toString())
    applyFixture(c)
    setParams((p) => ({ ...p, fixCase: c }))
    setKey((k) => k + 1)
  }, [])

  const switchLocale = useCallback((l: Locale) => {
    const url = new URL(window.location.href)
    url.searchParams.set('locale', l)
    window.history.replaceState({}, '', url.toString())
    setParams((p) => ({ ...p, locale: l }))
    setKey((k) => k + 1)
  }, [])

  // Apply initial fixture synchronously before first mount
  useState(() => applyFixture(params.fixCase))

  return (
    <LocaleContext.Provider value={params.locale}>
      {/* Controls hidden by default for clean screenshots; show with ?controls=1 or toggle */}
      {showControls ? (
        <div style={{ position: 'fixed', zIndex: 999, top: 4, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
          {FIXTURE_KEYS.map((c) => (
            <button
              key={c}
              onClick={() => switchCase(c)}
              style={{
                padding: '3px 8px', fontSize: '11px', borderRadius: 6,
                border: params.fixCase === c ? '2px solid #1f5c60' : '1px solid #aaa',
                background: params.fixCase === c ? '#1f5c60' : '#fff',
                color: params.fixCase === c ? '#fff' : '#333',
                cursor: 'pointer',
              }}
            >{c}</button>
          ))}
          <button
            onClick={() => switchLocale(params.locale === 'en' ? 'hu' : 'en')}
            style={{ padding: '3px 8px', fontSize: '11px', borderRadius: 6, border: '1px solid #aaa', background: '#fff', cursor: 'pointer' }}
          >{params.locale.toUpperCase()}</button>
          <button
            onClick={() => setShowControls(false)}
            style={{ padding: '3px 8px', fontSize: '11px', borderRadius: 6, border: '1px solid #aaa', background: '#fff', cursor: 'pointer' }}
          >✕</button>
        </div>
      ) : (
        <button
          onClick={() => setShowControls(true)}
          style={{ position: 'fixed', zIndex: 999, bottom: 4, right: 4, padding: '2px 6px', fontSize: '10px', borderRadius: 4, border: '1px solid #ccc', background: '#fff', opacity: 0.6, cursor: 'pointer' }}
        >☰</button>
      )}
      <AdventureMap
        key={key}
        onPlay={() => {}}
        onBook={() => {}}
        onLocale={switchLocale}
      />
    </LocaleContext.Provider>
  )
}

document.title = 'Lantern World \u2014 isolated review'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ReviewApp />
  </StrictMode>,
)

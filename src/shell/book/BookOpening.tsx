import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import tall from './art/book-tall.webp'
import coverImg from './art/book-cover-v1.webp'

/**
 * Module-level flag: intro plays once per app load.
 * Read synchronously in component body (not in effect) so StrictMode
 * first mount claims introPlayed=false, plays intro via effect. Second mount sees introPlayed=true, skips.
 * Real remount after game: sees introPlayed=true, skips.
 */
let introPlayed = false

/** Reset for tests only. */
export function _resetIntroPlayed() {
  introPlayed = false
}

// Named durations for each phase
const OPENING = 2100 // opening animations complete at 2.1s
const ZOOM = 850 // camera zoom into right page
const DISSOLVE = 300 // fade to launcher
const ZOOM_START = OPENING
const DISSOLVE_START = OPENING + ZOOM
const FALLBACK_TIMEOUT = OPENING + ZOOM + DISSOLVE + 100 // margin for safety

interface Props {
  onDone: () => void
}

export function BookOpening({ onDone }: Props) {
  const t = useT()

  // Decide synchronously whether this mount should animate.
  // per-instance shouldAnimate ref persists across StrictMode effect cleanup/setup.
  // First render: shouldAnimate reads null, sets true (intro not yet played). Effect runs, sets introPlayed.
  // StrictMode cleanup: shouldAnimate ref still true. StrictMode setup: shouldAnimate still true, effect runs again.
  // Real second mount (return from game): shouldAnimate reads null, sets false (introPlayed now true), skips.
  const shouldAnimate = useRef<boolean | null>(null)
  if (shouldAnimate.current === null) {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    shouldAnimate.current = !introPlayed && !reduced
  }

  const [phase, setPhase] = useState<'opening' | 'zoom' | 'dissolve' | 'done'>(
    shouldAnimate.current ? 'opening' : 'done'
  )

  // Latest-callback ref so finish() never goes stale when parent re-renders with new onDone
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  const doneCalledRef = useRef(false)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const mqlRef = useRef<MediaQueryList | null>(null)
  const motionCbRef = useRef<((e: MediaQueryListEvent) => void) | null>(null)
  const sceneRef = useRef<HTMLDivElement | null>(null)

  // Calculate zoom scale based on viewport and scene dimensions
  const updateZoomScale = useRef(() => {
    if (!sceneRef.current) return
    // Scene dimensions: W = min(0.4*innerWidth, 0.5*innerHeight), H = W*4/3
    const W = Math.min(0.4 * window.innerWidth, 0.5 * window.innerHeight)
    const H = (W * 4) / 3
    // Painted area in page art: 0.84 of scene size
    const paintedW = 0.84 * W
    const paintedH = 0.84 * H
    // Zoom scale to fill viewport: max(viewportW/paintedW, viewportH/paintedH) * 1.08
    const scale = Math.max(
      window.innerWidth / paintedW,
      window.innerHeight / paintedH
    ) * 1.08
    sceneRef.current?.style.setProperty('--bo-zoom', scale.toString())
  }).current

  const finish = useRef(() => {
    if (doneCalledRef.current) return
    doneCalledRef.current = true
    // Clear all pending timers and listeners
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
    if (mqlRef.current && motionCbRef.current) {
      mqlRef.current.removeEventListener('change', motionCbRef.current)
    }
    setPhase('done')
    onDoneRef.current()
  }).current

  useEffect(() => {
    if (!shouldAnimate.current) {
      // Immediate finish — reduced motion or replay
      finish()
      return
    }

    // Claim introPlayed for all future mounts
    introPlayed = true

    // Calculate initial zoom scale
    updateZoomScale()

    // Listen for reduced-motion changes mid-intro
    const mql = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    mqlRef.current = mql ?? null
    const onMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) finish()
    }
    motionCbRef.current = onMotionChange
    mql?.addEventListener?.('change', onMotionChange)

    // Listen for window resize to update zoom scale safely
    const handleResize = () => {
      updateZoomScale()
    }
    window.addEventListener('resize', handleResize)

    // Phase transitions: opening → zoom → dissolve
    const t1 = setTimeout(() => setPhase('zoom'), ZOOM_START)
    timersRef.current.push(t1)

    const t2 = setTimeout(() => setPhase('dissolve'), DISSOLVE_START)
    timersRef.current.push(t2)

    // Fallback if transitionend never fires
    const t3 = setTimeout(finish, FALLBACK_TIMEOUT)
    timersRef.current.push(t3)

    return () => {
      mql?.removeEventListener?.('change', onMotionChange)
      window.removeEventListener('resize', handleResize)
      timersRef.current.forEach(clearTimeout)
      timersRef.current = []
    }
  }, [finish])

  const handleTransitionEnd = (e: React.TransitionEvent) => {
    // Only react to our own overlay's opacity transition, not children
    if (e.target !== e.currentTarget) return
    if (e.propertyName !== 'opacity') return
    if (phase === 'dissolve') finish()
  }

  if (phase === 'done') return null

  // Keep bo-animate throughout opening, zoom, AND dissolve so CSS fill:both holds final transforms
  const animating = phase === 'opening' || phase === 'zoom' || phase === 'dissolve'

  return (
    <div
      className={`bo-overlay${phase === 'dissolve' ? ' bo-dissolve' : ''}`}
      onTransitionEnd={handleTransitionEnd}
      role="presentation"
    >
      <div className="bo-backdrop" />

      <div
        ref={sceneRef}
        className={`bo-scene${phase === 'zoom' || phase === 'dissolve' ? ' bo-zoom' : ''}`}
      >
        <div className={`bo-book${animating ? ' bo-animate' : ''}`}>
          {/* Back cover */}
          <div className="bo-back" />

          {/* Stationary right page — stays visible after sheets turn away */}
          <div className="bo-right-page">
            <img className="bo-page-art" src={tall} alt="" draggable={false} />
          </div>

          {/* Turning sheets (two-faced: cream front, cream+art back) */}
          <div className="bo-pages">
            <div className="bo-leaf bo-leaf-1">
              <div className="bo-leaf-front" />
              <div className="bo-leaf-back" />
            </div>
            <div className="bo-leaf bo-leaf-2">
              <div className="bo-leaf-front" />
              <div className="bo-leaf-back">
                <img className="bo-page-art" src={tall} alt="" draggable={false} />
              </div>
            </div>
          </div>

          {/* Front cover */}
          <div className="bo-cover">
            <div className="bo-cover-front">
              <img className="bo-cover-art" src={coverImg} alt="" draggable={false} />
            </div>
            <div className="bo-cover-inside" />
          </div>
        </div>
      </div>

      <button
        className="bo-skip"
        onClick={finish}
        aria-label={t('book.skipIntro')}
      >
        {t('book.skipIntro')}
      </button>
    </div>
  )
}

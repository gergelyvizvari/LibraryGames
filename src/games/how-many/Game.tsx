import { useEffect, useRef, useState } from 'react'
import { useTimeouts } from '../../kit/hooks'
import { makeRng } from '../../kit/random'
import { PaintedScene, worldStyle, type PaintedView } from '../../kit/painted'
import { useStage } from '../../kit/SceneShell'
import { sound } from '../../kit/sound'
import type { GameProps } from '../../kit/types'
import { ObjectArt } from '../../kit/art/matching-v1/MatchingArt'
import { Thing, type ThingId } from '../../kit/things'
import badgerBlink from './art/badger-blink.webp'
import badgerHappy from './art/badger-happy.webp'
import badgerSad from './art/badger-sad.webp'
import badger from './art/badger.webp'
import roomTall from './art/room-tall.webp'
import room from './art/room.webp'
import { countRange, flashMs, makeDots, optionCount, options, pointsFor } from './logic'

type Face = 'idle' | 'blink' | 'happy' | 'sad'
const BADGER: [Face, string][] = [
  ['idle', badger],
  ['blink', badgerBlink],
  ['happy', badgerHappy],
  ['sad', badgerSad],
]

/** The badger blinks now and then while it waits. */
function useBlink() {
  const [shut, setShut] = useState(false)
  useEffect(() => {
    let timer = 0
    const next = (open: boolean) => {
      timer = window.setTimeout(
        () => {
          setShut(open)
          next(!open)
        },
        open ? 2600 + Math.random() * 2600 : 150,
      )
    }
    next(true)
    return () => clearTimeout(timer)
  }, [])
  return shut
}

type ViewId = 'wide' | 'tall'

/** The woodland schoolroom; the things flash on its painted chalkboard. */
const VIEWS: PaintedView<ViewId>[] = [
  { id: 'wide', painting: room, world: { w: 1280, h: 800 }, focus: { x: 300, y: 0, w: 960, h: 800 }, play: { x: 410, y: 106, w: 476, h: 400 }, ground: '#d67e35', sayAt: { x: 1000, y: 330 } },
  { id: 'tall', painting: roomTall, world: { w: 720, h: 1152 }, focus: { x: 0, y: 180, w: 720, h: 940 }, ground: '#d97d36', sayAt: { x: 360, y: 250 } },
]

/** The chalkboard's green (where the things show) and the badger. */
const SPOTS: Record<ViewId, { board: { x: number; y: number; w: number; h: number }; badger: { x: number; bottom: number; h: number } }> = {
  wide: { board: { x: 410, y: 106, w: 476, h: 400 }, badger: { x: 1120, bottom: 790, h: 300 } },
  tall: { board: { x: 134, y: 286, w: 452, h: 380 }, badger: { x: 590, bottom: 1110, h: 270 } },
}

/** Looks in one stage. */
const STAGE = 6
// Something different to count every round.
const things: ThingId[] = ['apple', 'fish', 'star', 'ladybird', 'balloon', 'mushroom', 'flower', 'cookie', 'acorn', 'berries', 'heart', 'leaf', 'snowball', 'pine']

/**
 * Fixed, well-separated positions for counts 1–4 in count mode (level 1).
 * Values are percentages of the board area. Chosen so that at ~22% object size
 * the items do not overlap and sit comfortably away from the edges.
 */
const COUNT_POSITIONS: Record<number, { x: number; y: number }[]> = {
  1: [{ x: 50, y: 50 }],
  2: [{ x: 28, y: 50 }, { x: 72, y: 50 }],
  3: [{ x: 25, y: 38 }, { x: 75, y: 38 }, { x: 50, y: 68 }],
  4: [{ x: 25, y: 32 }, { x: 75, y: 32 }, { x: 25, y: 68 }, { x: 75, y: 68 }],
}

export default function HowMany({ level, seed, t, onFinish }: GameProps) {
  const rng = useRef(makeRng(seed)).current
  const count = optionCount(level)
  // Level 1: objects stay visible while answering (counting mode).
  // Higher levels: objects flash briefly then hide (estimation mode).
  const countMode = level <= 1

  const makeRound = () => {
    const n = rng.int(...countRange(level))
    // Always call makeDots so the rng advances consistently across levels.
    const rawDots = makeDots(rng, n)
    // Count mode uses fixed, clearly separated positions instead of random ones.
    const dots = countMode && n <= 4 ? COUNT_POSITIONS[n] : rawDots
    return { n, dots, options: options(rng, n, count), thing: rng.pick(things) }
  }
  const [round, setRound] = useState(makeRound)
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<'show' | 'guess' | 'result'>('show')
  const [message, setMessage] = useState('')
  const stage = useStage(STAGE, onFinish)
  const later = useTimeouts()
  const blink = useBlink()
  const [result, setResult] = useState<'happy' | 'sad' | null>(null)

  const nextRound = () => {
    setRound(makeRound())
    setIndex(i => i + 1)
    setPhase('show')
    setResult(null)
  }

  useEffect(() => {
    if (phase !== 'show') return
    sound.pop()
    // Count mode: objects stay visible; no auto-transition to 'guess'.
    if (!countMode) later(() => setPhase('guess'), flashMs(level))
  }, [phase, index, level, countMode, later])

  const guess = (g: number) => {
    // Count mode allows answering from 'show'; otherwise only from 'guess'.
    if (phase === 'result') return
    if (!countMode && phase !== 'guess') return
    const pts = pointsFor(g, round.n)
    setMessage(pts === 20 ? t('exact') : pts > 0 ? t('close', { n: round.n }) : t('itWas', { n: round.n }))
    setPhase('result')
    setResult(pts === 20 ? 'happy' : 'sad')
    if (pts < 20) sound.tone(pts > 0 ? 500 : 220, 0.12, 'triangle')
    if (pts === 20 ? stage.good(pts) : stage.miss()) return
    // Count mode wrong answer: show explicit continue button (no auto-advance).
    // Count mode right answer or any estimation answer: auto-advance after 1300ms.
    if (countMode && pts < 20) return
    later(() => { nextRound() }, 1300)
  }

  const face: Face = result ?? (blink ? 'blink' : 'idle')

  // Show phase say bubble: in count mode invite counting calmly; in estimation mode
  // say "Look!" to signal the flash.
  const showSay = countMode ? t('count') : t('look')

  return (
    <PaintedScene
      views={VIEWS}
      say={phase === 'show' ? showSay : phase === 'guess' ? t('howMany') : message}
      stage={stage}
      className="how-many" glow={{ x: 50, y: 34 }}
      trayHeight={100}
      tray={
        // Count mode wrong answer: show full-width Continue button in tray.
        (phase === 'result' && countMode && result === 'sad') ? (
          <button className="hm-continue-tray" onClick={nextRound}>
            {t('next')}
          </button>
        ) : (
          <div className="hm-options" style={{ ['--hm-cols' as string]: count }}>
            {round.options.map((o) => (
              <button
                key={`${index}-${o}`}
                className="choice-btn"
                // Count mode: enabled from 'show' phase onwards; estimation mode: 'guess' only.
                disabled={phase === 'result' || (!countMode && phase !== 'guess')}
                onClick={() => guess(o)}
              >
                {o}
              </button>
            ))}
          </div>
        )
      }
    >
      {(view) => {
        const at = SPOTS[view]
        return (
          <>
            <div className={`hm-char${result === 'happy' ? ' hm-cheer' : ''}`} style={worldStyle(at.badger.x, at.badger.bottom, at.badger.h)}>
              {BADGER.map(([f, src]) => (
                <img key={f} src={src} alt="" draggable={false} className={f === face ? '' : 'hm-off'} />
              ))}
            </div>
            <div className="hm-board" style={{ left: at.board.x, top: at.board.y, width: at.board.w, height: at.board.h }}>
              {/* Show dots during 'show', 'result', and in count mode also during 'guess'. */}
              {(phase === 'show' || phase === 'result' || (countMode && phase === 'guess')) &&
                round.dots.map((d, i) => (
                  <span
                    key={`${index}-${i}`}
                    // Count mode: dots stay fully visible even during result for recounting.
                    className={[
                      'hm-dot',
                      countMode ? 'hm-dot-big' : '',
                      phase === 'result' && !countMode ? 'hm-faint' : '',
                    ].filter(Boolean).join(' ')}
                    style={{ left: `${d.x}%`, top: `${d.y}%` }}
                  >
                    {/* Count mode: use large painted ObjectArt for high-contrast visibility. */}
                    {countMode
                      ? <ObjectArt id={round.thing as ThingId} className="hm-painted-obj" />
                      : <Thing id={round.thing} />}
                  </span>
                ))}
              {phase === 'guess' && !countMode && <span className="hm-question">?</span>}
              {/* In count mode, do NOT show the centred answer overlay for wrong answers
                  (it would cover the objects the child is trying to recount). */}
              {phase === 'result' && (!countMode || result === 'happy') && (
                <span className={`hm-answer${result === 'happy' ? ' hm-right' : ''}`}>{round.n}</span>
              )}
            </div>
          </>
        )
      }}
    </PaintedScene>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import type { CritterKind } from '../../kit/critters'
import { useTimeouts } from '../../kit/hooks'
import { PaintedScene, worldStyle, type PaintedView } from '../../kit/painted'
import { makeRng } from '../../kit/random'
import { useStage } from '../../kit/SceneShell'
import { sound } from '../../kit/sound'
import type { GameProps } from '../../kit/types'
import bearHappy from './art/bear-happy.webp'
import bearSad from './art/bear-sad.webp'
import bear from './art/bear.webp'
import bunnyHappy from './art/bunny-happy.webp'
import bunnySad from './art/bunny-sad.webp'
import bunny from './art/bunny.webp'
import cake from './art/cake.webp'
import chair from './art/chair.webp'
import cup from './art/cup.webp'
import foxHappy from './art/fox-happy.webp'
import fox from './art/fox.webp'
import hedgehogHappy from './art/hedgehog-happy.webp'
import hedgehogSad from './art/hedgehog-sad.webp'
import hedgehog from './art/hedgehog.webp'
import mouseHappy from './art/mouse-happy.webp'
import mouseSad from './art/mouse-sad.webp'
import mouse from './art/mouse.webp'
import owlHappy from './art/owl-happy.webp'
import owlSad from './art/owl-sad.webp'
import owl from './art/owl.webp'
import roomTall from './art/room-tall.webp'
import room from './art/room.webp'
import squirrelHappy from './art/squirrel-happy.webp'
import squirrelSad from './art/squirrel-sad.webp'
import squirrel from './art/squirrel.webp'
import windowArt from './art/window.webp'
import { isSet, makeTable, TABLES, wishState, type Seating, type Table, type Wish, type WishState } from './logic'

type Mood = 'idle' | 'happy' | 'sad'
const MOODS: Mood[] = ['idle', 'happy', 'sad']

/** Each guest's painted faces. The fox is the host and never a guest. */
const FACES: Record<Exclude<CritterKind, 'fox'>, Record<Mood, string>> = {
  owl: { idle: owl, happy: owlHappy, sad: owlSad },
  bunny: { idle: bunny, happy: bunnyHappy, sad: bunnySad },
  bear: { idle: bear, happy: bearHappy, sad: bearSad },
  hedgehog: { idle: hedgehog, happy: hedgehogHappy, sad: hedgehogSad },
  squirrel: { idle: squirrel, happy: squirrelHappy, sad: squirrelSad },
  mouse: { idle: mouse, happy: mouseHappy, sad: mouseSad },
}
const faces = (kind: CritterKind) => FACES[kind as Exclude<CritterKind, 'fox'>]

type ViewId = 'wide' | 'tall'

/** The dining room; the focus is the table with the guests' wishes above it (and the fox on the rug when upright). */
const VIEWS: PaintedView<ViewId>[] = [
  { id: 'wide', painting: room, world: { w: 1280, h: 800 }, focus: { x: 20, y: 150, w: 1240, h: 500 }, play: { x: 200, y: 170, w: 860, h: 430 }, ground: '#bd662f', sayAt: { x: 640, y: 196 } },
  { id: 'tall', painting: roomTall, world: { w: 720, h: 1152 }, focus: { x: 0, y: 290, w: 720, h: 770 }, ground: '#b75f29', sayAt: { x: 380, y: 290 } },
]

/** Where the table is in each painting, how big the guests may be and where the fox stands. */
const TABLE_AT: Record<ViewId, {
  top: number
  front: number
  left: number
  right: number
  maxH: number
  bubble: number
  host: { x: number; bottom: number; h: number } | null
}> = {
  wide: { top: 452, front: 478, left: 200, right: 1060, maxH: 290, bubble: 64, host: { x: 1178, bottom: 730, h: 340 } },
  tall: { top: 518, front: 545, left: 40, right: 680, maxH: 300, bubble: 84, host: null },
}

/** How much of a seated guest shows above the table. */
const SHOWN = 0.64

/** Each cup gets its own colour. */
const CUP_HUE = [0, 150, 250, 300, 40, 200]

const WISH_KEY = { window: 'wish.window', cake: 'wish.cake', next: 'wish.next', apart: 'wish.apart' } as const

const moodFor = (state: WishState, done: boolean): Mood => (done || state === 'ok' ? 'happy' : state === 'broken' ? 'sad' : 'idle')

/** A wish in a little cream bubble. */
function WishBubble({ wish, guests, sad = false }: { wish: Wish; guests: CritterKind[]; sad?: boolean }) {
  return (
    <span className={`fe-wish${sad ? ' fe-sad' : ''}`}>
      {wish.kind === 'window' && <img src={windowArt} alt="" draggable={false} />}
      {wish.kind === 'cake' && <img src={cake} alt="" draggable={false} />}
      {(wish.kind === 'next' || wish.kind === 'apart') && (
        <>
          <span className="fe-head">
            <img src={faces(guests[wish.who]).idle} alt="" draggable={false} />
          </span>
          {wish.kind === 'next' ? (
            <svg viewBox="-10 -10 20 20" className="fe-sign" aria-hidden>
              <path d="M0 8 C-12 -1 -7 -10 0 -4 C7 -10 12 -1 0 8Z" fill="#e2607e" />
            </svg>
          ) : (
            <svg viewBox="-10 -10 20 20" className="fe-sign" aria-hidden>
              <circle r="7.5" fill="#fffaf0" stroke="#d9506a" strokeWidth="2.6" />
              <path d="M-5 5 L5 -5" stroke="#d9506a" strokeWidth="2.6" />
            </svg>
          )}
        </>
      )}
    </span>
  )
}

const DRAG_THRESHOLD = 8

type DragState = {
  id: number
  guest: number
  fromSeat: number | null  // null = from tray
  startX: number; startY: number
  lastX: number; lastY: number  // updated each move; meaningful only when crossed
  crossed: boolean               // threshold exceeded — drag is live, not a tap
}

export default function ForestFeast({ level, seed, t, onFinish }: GameProps) {
  const rng = useRef(makeRng(seed)).current
  const [table, setTable] = useState<Table>(() => makeTable(rng, level))
  const [seating, setSeating] = useState<Seating>(() => Array(table.guests.length).fill(null))
  const [picked, setPicked] = useState<number | null>(null)
  const [say, setSay] = useState(t('say'))
  const [busy, setBusy] = useState(false)
  const stage = useStage(TABLES, onFinish)
  const later = useTimeouts()
  const n = table.guests.length
  const short = window.innerHeight < 500

  // Drag state: tracked in a ref to avoid spurious re-renders during movement.
  const dragRef = useRef<DragState | null>(null)
  const [ghost, setGhost] = useState<{ guest: number; x: number; y: number } | null>(null)
  const trayRef = useRef<HTMLDivElement | null>(null)

  // Ref-stable drop resolver: assigned on every render so it always captures fresh
  // dropOnSeat / dropOnTray / seating. The global pointerup effect (registered once)
  // calls this so it resolves drops with the latest callbacks.
  const resolveDropAtRef = useRef<((d: DragState, x: number, y: number) => void) | null>(null)

  const states = useMemo(() => table.guests.map((_, g) => wishState(table, seating, g)), [table, seating])
  const waiting = table.guests.map((_, g) => g).filter((g) => !seating.includes(g))

  const explain = (g: number) => {
    const wish = table.wishes[g]
    return t(wish ? WISH_KEY[wish.kind] : 'wish.none')
  }

  const pick = (g: number) => {
    if (busy || stage.over) return
    sound.tap()
    if (picked === g) {
      setPicked(null)
      if (seating.includes(g)) setSeating(seating.map((x) => (x === g ? null : x)))
      setSay(t('say'))
      return
    }
    setPicked(g)
    setSay(explain(g))
  }

  const sit = (s: number) => {
    if (busy || stage.over) return
    const there = seating[s]
    if (picked === null) {
      if (there !== null) pick(there)
      return
    }
    if (there === picked) {
      pick(picked)
      return
    }
    const next = [...seating]
    const from = next.indexOf(picked)
    if (from >= 0) next[from] = there
    next[s] = picked
    setSeating(next)
    setPicked(null)
    if (isSet(table, next)) {
      setBusy(true)
      setSay(t('done'))
      if (stage.good()) return
      later(() => {
        const fresh = makeTable(rng, level)
        setTable(fresh)
        setSeating(Array(fresh.guests.length).fill(null))
        setSay(t('say'))
        setBusy(false)
      }, 1800)
      return
    }
    if (next.every((g) => g !== null)) {
      stage.slip()
      setSay(t('fix'))
      return
    }
    sound.tone(440 + next.filter((g) => g !== null).length * 60, 0.1, 'triangle', 0.12)
    setSay(wishState(table, next, picked) === 'broken' ? explain(picked) : t('say'))
  }

  /** Drop a dragged guest onto a seat. Replicates sit() logic with explicit source. */
  const dropOnSeat = (guest: number, fromSeat: number | null, toSeat: number) => {
    if (busy || stage.over) return
    const there = seating[toSeat]
    if (there === guest) return  // dropped back on own seat
    sound.tap()
    const next = [...seating]
    const from = fromSeat !== null ? fromSeat : next.indexOf(guest)
    if (from >= 0) next[from] = there  // displaced guest fills the source (or tray if null)
    next[toSeat] = guest
    setSeating(next)
    setPicked(null)
    if (isSet(table, next)) {
      setBusy(true)
      setSay(t('done'))
      if (stage.good()) return
      later(() => {
        const fresh = makeTable(rng, level)
        setTable(fresh)
        setSeating(Array(fresh.guests.length).fill(null))
        setSay(t('say'))
        setBusy(false)
      }, 1800)
      return
    }
    if (next.every((g) => g !== null)) {
      stage.slip()
      setSay(t('fix'))
      return
    }
    sound.tone(440 + next.filter((g) => g !== null).length * 60, 0.1, 'triangle', 0.12)
    setSay(wishState(table, next, guest) === 'broken' ? explain(guest) : t('say'))
  }

  /** Drop a dragged seated guest back onto the waiting tray. */
  const dropOnTray = (guest: number, fromSeat: number | null) => {
    if (busy || stage.over || fromSeat === null) return
    sound.tap()
    setSeating((s) => s.map((x) => (x === guest ? null : x)))
    setPicked(null)
    setSay(t('say'))
  }

  /** Resolve a drag release: check drop target, fall back to tap if threshold wasn't reached. */
  const onDragUp = (e: React.PointerEvent, tapFallback: () => void) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) {
      // No drag was in flight from this element: treat pointer release as a tap.
      tapFallback()
      return
    }
    dragRef.current = null
    setGhost(null)

    if (!d.crossed) {
      tapFallback()
      return
    }

    resolveDropAtRef.current?.(d, e.clientX, e.clientY)
  }

  const onDragMove = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY)
    if (dist > DRAG_THRESHOLD) {
      d.lastX = e.clientX
      d.lastY = e.clientY
      d.crossed = true
      setGhost({ guest: d.guest, x: e.clientX, y: e.clientY })
    }
  }

  const onDragCancel = (e: React.PointerEvent) => {
    if (!dragRef.current || dragRef.current.id !== e.pointerId) return
    dragRef.current = null
    setGhost(null)
  }

  // Updated every render: resolves a drag release at world coordinates.
  // Used by onDragUp (React path) and by the global pointerup fallback.
  resolveDropAtRef.current = (d: DragState, x: number, y: number) => {
    const els = document.elementsFromPoint(x, y) as HTMLElement[]
    for (const el of els) {
      const seatStr = el.getAttribute('data-seat-idx')
      if (seatStr !== null) { dropOnSeat(d.guest, d.fromSeat, parseInt(seatStr, 10)); return }
      if (trayRef.current && (el === trayRef.current || trayRef.current.contains(el))) {
        dropOnTray(d.guest, d.fromSeat); return
      }
    }
    // Invalid / outside drop: restore without penalty.
  }

  // Global fallback registered once. pointerup resolves a valid drag (threshold crossed);
  // pointercancel always restores cleanly without a drop.
  useEffect(() => {
    const globalUp = (e: PointerEvent) => {
      const d = dragRef.current
      if (!d || d.id !== e.pointerId) return
      dragRef.current = null
      setGhost(null)
      if (d.crossed) resolveDropAtRef.current?.(d, d.lastX, d.lastY)
    }
    const globalCancel = (e: PointerEvent) => {
      if (!dragRef.current || dragRef.current.id !== e.pointerId) return
      dragRef.current = null
      setGhost(null)
    }
    document.addEventListener('pointerup', globalUp)
    document.addEventListener('pointercancel', globalCancel)
    return () => {
      document.removeEventListener('pointerup', globalUp)
      document.removeEventListener('pointercancel', globalCancel)
    }
  }, [])

  /** Begin tracking a potential drag on a guest button (tray or seated). */
  const startDrag = (e: React.PointerEvent, guest: number, fromSeat: number | null) => {
    if (busy || stage.over) return
    dragRef.current = { id: e.pointerId, guest, fromSeat, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY, crossed: false }
    const el = e.currentTarget as HTMLElement
    if (typeof el.setPointerCapture === 'function') el.setPointerCapture(e.pointerId)
  }

  return (
    <>
      <PaintedScene
        views={VIEWS}
        say={say}
        stage={stage}
        className="forest-feast"
        glow={{ x: 50, y: 34 }}
        trayHeight={short ? 110 : 170}
        tray={
          <div className="fe-tray" ref={trayRef}>
            {waiting.length === 0 ? (
              <span className="fe-all">{t('allSeated')}</span>
            ) : (
              waiting.map((g) => {
                const wish = table.wishes[g]
                return (
                  <button
                    key={`${stage.done}-${g}`}
                    className={`fe-wait${picked === g ? ' fe-wait-on' : ''}${ghost?.guest === g ? ' fe-dragging' : ''}`}
                    onPointerDown={(e) => startDrag(e, g, null)}
                    onPointerMove={onDragMove}
                    onPointerUp={(e) => onDragUp(e, () => pick(g))}
                    onPointerCancel={onDragCancel}
                    onLostPointerCapture={onDragCancel}
                    aria-pressed={picked === g}
                    aria-label={t('guest', { n: g + 1 })}
                  >
                    {wish && <WishBubble wish={wish} guests={table.guests} />}
                    <img src={faces(table.guests[g]).idle} alt="" draggable={false} />
                  </button>
                )
              })
            )}
          </div>
        }
      >
        {(view) => {
          const at = TABLE_AT[view]
          const seatW = (at.right - at.left) / n
          const x = (s: number) => at.left + seatW * (s + 0.5)
          const h = Math.min(at.maxH, seatW * 1.7)
          const headTop = at.top - SHOWN * h
          const chairW = Math.min(seatW * 0.8, 150)
          const chairH = chairW / 0.75
          const k = Math.min(1, seatW / 170)
          const bubble = at.bubble * Math.min(1, seatW / 150)
          return (
            <div key={stage.done} className="fe-room">
              {/* Chairs and guests stand behind the table, cut off by its top. */}
              <div className="fe-behind" style={{ height: at.top }}>
                {seating.map((g, s) => (
                  <div key={s}>
                    <img className="fe-prop" src={chair} alt="" style={worldStyle(x(s), at.top + 0.48 * chairH, chairH)} />
                    {g === null && (picked !== null || ghost !== null) && (
                      <span
                        className={`fe-free${ghost ? ' fe-drop-hint' : ''}`}
                        style={{ left: x(s), top: at.top - 0.3 * chairH, width: chairW * 0.6, height: chairW * 0.6 }}
                      />
                    )}
                  </div>
                ))}
                {seating.map((g, s) => {
                  if (g === null) return null
                  const mood = moodFor(states[g], busy)
                  const isDragged = ghost?.guest === g
                  return (
                    <div
                      key={`g${g}`}
                      className={`fe-guest${picked === g ? ' fe-picked' : ''}${busy ? ' fe-hop' : ''}${isDragged ? ' fe-dragging' : ''}`}
                      style={worldStyle(x(s), at.top + (1 - SHOWN) * h, h)}
                    >
                      {MOODS.map((m) => (
                        <img key={m} src={faces(table.guests[g])[m]} alt="" draggable={false} className={m === mood ? '' : 'fe-off'} />
                      ))}
                    </div>
                  )
                })}
              </div>

              {/* The cake in front of its chair and a cup in front of every other one. */}
              {seating.map((_, s) =>
                s === table.cake ? (
                  <img key={`c${s}`} className="fe-prop" src={cake} alt="" style={worldStyle(x(s), at.front - 2, 92 * k)} />
                ) : (
                  <img key={`c${s}`} className="fe-prop" src={cup} alt="" style={{ ...worldStyle(x(s), at.front - 6, 50 * k), filter: `hue-rotate(${CUP_HUE[s % CUP_HUE.length]}deg)` }} />
                ),
              )}

              {/* The fox hosts the feast (on a wide screen). */}
              {at.host && (
                <div className={`fe-host${busy ? ' fe-happy' : ''}`} style={worldStyle(at.host.x, at.host.bottom, at.host.h)}>
                  <img src={fox} alt="" draggable={false} className={busy ? 'fe-off' : ''} />
                  <img src={foxHappy} alt="" draggable={false} className={busy ? '' : 'fe-off'} />
                </div>
              )}

              {/* A seated guest shows its wish while it is not kept, or while it is picked. */}
              {seating.map((g, s) => {
                const wish = g === null ? null : table.wishes[g]
                if (g === null || !wish || busy || (states[g] === 'ok' && picked !== g)) return null
                return (
                  <div key={`w${g}`} className="fe-wish-at" style={{ left: x(s), top: headTop - 4 - (picked === g ? 0.06 * h : 0), fontSize: bubble }}>
                    <WishBubble wish={wish} guests={table.guests} sad={states[g] === 'broken'} />
                  </div>
                )
              })}

              {/* Seat hit areas: drag starts here for occupied seats; tap-only for empty seats. */}
              {seating.map((g, s) => (
                <button
                  key={`s${s}`}
                  // Drop hint on ALL seats (occupied or not) when dragging: swapping is valid.
                  className={`fe-seat${ghost ? ' fe-drop-hint' : ''}`}
                  data-seat-idx={s}
                  style={{ left: x(s) - seatW / 2, top: headTop - 1.3 * bubble, width: seatW, height: at.front + 110 - (headTop - 1.3 * bubble) }}
                  onPointerDown={(e) => {
                    if (g !== null && !busy && !stage.over) startDrag(e, g, s)
                    // Empty seats: no drag; tap is handled in onPointerUp fallback.
                  }}
                  onPointerMove={onDragMove}
                  onPointerUp={(e) => onDragUp(e, () => sit(s))}
                  onPointerCancel={onDragCancel}
                  onLostPointerCapture={onDragCancel}
                  aria-label={t('seat', { n: s + 1 })}
                  aria-pressed={g !== null}
                />
              ))}
            </div>
          )
        }}
      </PaintedScene>

      {/* Ghost: the dragged guest follows the pointer, rendered outside the painted canvas. */}
      {ghost && (
        <div className="fe-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden>
          <img src={faces(table.guests[ghost.guest]).idle} alt="" draggable={false} />
        </div>
      )}
    </>
  )
}

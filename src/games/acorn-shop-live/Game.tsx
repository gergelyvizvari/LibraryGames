import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale } from '../../i18n'
import { useSize, useTimeouts } from '../../kit/hooks'
import { LiveMonster, type MonsterApi } from '../../kit/monster/LiveMonster'
import { skins } from '../../kit/monster/skins'
import { loadPet } from '../../kit/pet'
import { makeRng } from '../../kit/random'
import { SceneTray, StagePips } from '../../kit/scene'
import { sound, vibrate } from '../../kit/sound'
import type { GameProps } from '../../kit/types'
import { speak, stopSpeaking } from '../../kit/voice'
import { AcornCoin, COIN_LOOK, SNACK_ART } from './art'
import { STAGE, makeTask, pay, specFor, sum, type Coin, type Task } from './logic'
import { PriceTag, ShopBack, ShopFront, shopLayout } from './Shop'
import { Squirrel, type SquirrelApi } from './Squirrel'

type Point = { x: number; y: number }

const still = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Moves `el` (fixed, centred on its point) from `a` to `b` along a little arc, then calls `done`. */
function fly(el: HTMLElement, a: Point, b: Point, ms: number, arc: number, done: () => void, scale = 1) {
  if (still()) {
    done()
    return
  }
  const start = performance.now()
  const frame = (now: number) => {
    const k = Math.min(1, (now - start) / ms)
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
    const x = a.x + (b.x - a.x) * e
    const y = a.y + (b.y - a.y) * e - Math.sin(Math.PI * k) * arc
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${Math.sin(k * Math.PI) * 25}deg) scale(${1 + (scale - 1) * e})`
    if (k < 1) requestAnimationFrame(frame)
    else done()
  }
  requestAnimationFrame(frame)
}

const centre = (el: Element): Point => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

/** A coin on the counter, and where in the purse it came from (when the purse can run out). */
interface Paid {
  coin: Coin
  from: number | null
  key: number
}

function CoinSvg({ value }: { value: number }) {
  const r = COIN_LOOK[value].r
  return (
    <svg viewBox={`${-r - 4} ${-r - 8} ${2 * r + 8} ${2 * r + 18}`} aria-hidden focusable="false">
      <AcornCoin value={value} />
    </svg>
  )
}

export default function AcornShopLive({ level, seed, t, onFinish }: GameProps) {
  const locale = useLocale()
  const rng = useRef(makeRng(seed)).current
  const spec = specFor(level)
  const lastTask = useRef<Task | undefined>(undefined)
  const nextTask = () => {
    const task = makeTask(rng, level, lastTask.current)
    lastTask.current = task
    return task
  }
  const [task, setTask] = useState(nextTask)
  const [round, setRound] = useState(0)
  const [paid, setPaid] = useState<Paid[]>([])
  const [sold, setSold] = useState(0)
  const [over, setOver] = useState(false)
  const [solved, setSolved] = useState(false)
  const [done, setDone] = useState(false)
  const [message, setMessage] = useState(() => t('say', { n: task.price }))
  /** The coin in the air (dragged or flying). */
  const [held, setHeld] = useState<{ coin: Coin; from: number | null; slot: number } | null>(null)
  const [snackGone, setSnackGone] = useState(false)
  const stats = useRef({ score: 0, clean: 0, slips: 0, combo: 0 })
  const busy = useRef(false)
  const coinKey = useRef(0)
  const squirrel = useRef<SquirrelApi>(null)
  const customer = useRef<MonsterApi>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const snackGhost = useRef<HTMLDivElement>(null)
  const counter = useRef<SVGRectElement>(null)
  const snackEl = useRef<SVGGElement>(null)
  const purseEl = useRef<HTMLDivElement>(null)
  const [room, size] = useSize<HTMLDivElement>()
  const later = useTimeouts()
  const l = shopLayout(size.w, size.h)
  const total = sum(paid.map((p) => p.coin))
  const [pet] = useState(loadPet)
  const skin = skins[pet?.skin ?? 0] ?? skins[0]

  useEffect(() => {
    speak(message, locale)
  }, [message, locale])
  useEffect(() => stopSpeaking, [])

  // Both characters watch the finger.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      squirrel.current?.look({ x: e.clientX, y: e.clientY })
      customer.current?.look({ x: e.clientX, y: e.clientY })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', move)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
    }
  }, [])

  const counterSpot = (): Point => {
    const r = counter.current?.getBoundingClientRect()
    if (!r) return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }

  const finishRound = useCallback(
    (slipped: boolean) => {
      const s = stats.current
      if (!slipped) {
        s.clean++
        s.combo++
      } else s.combo = 0
      s.score += slipped ? 5 : 10 + Math.min(10, s.combo * 2)
      const count = sold + 1
      setSolved(true)
      setMessage(t('yes'))
      squirrel.current?.happy()
      sound.good(s.combo)
      // The snack hops over the counter to the customer, who munches it.
      const from = snackEl.current ? centre(snackEl.current) : null
      const to = customer.current?.mouth()
      const el = snackGhost.current
      if (from && to && el) {
        setSnackGone(true)
        el.style.visibility = 'visible'
        later(() =>
          fly(el, from, to, 650, 120, () => {
            el.style.visibility = 'hidden'
            customer.current?.eat(0.6)
            later(() => customer.current?.happy(), 350)
          }, 0.4),
        250)
      }
      later(() => {
        setSold(count)
        if (count >= STAGE) {
          setDone(true)
          setMessage(t('allDone'))
          onFinish({ score: s.score, accuracy: s.clean / Math.max(1, s.clean + s.slips) })
          return
        }
        const next = nextTask()
        setTask(next)
        setRound((r) => r + 1)
        setPaid([])
        setSolved(false)
        setOver(false)
        setSnackGone(false)
        setMessage(t('say', { n: next.price }))
        busy.current = false
      }, 2300)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sold, t],
  )

  const slipped = useRef(false)

  /** A coin landed on the counter. */
  const land = (coin: Coin, from: number | null) => {
    const result = pay(
      paid.map((p) => p.coin),
      coin,
      task.price,
    )
    const now = [...paid, { coin, from, key: coinKey.current++ }]
    setPaid(now)
    squirrel.current?.nod()
    sound.tone(560 + paid.length * 70, 0.09, 'triangle', 0.15)
    sound.tone(1100 + paid.length * 70, 0.05, 'sine', 0.08, 0.05)
    vibrate(10)
    if (result === 'exact') {
      busy.current = true
      finishRound(slipped.current)
      slipped.current = false
      return
    }
    if (result === 'over') {
      stats.current.slips++
      slipped.current = true
      setOver(true)
      squirrel.current?.oops()
      sound.bad()
      vibrate(40)
      setMessage(t('over', { n: task.price }))
      return
    }
    setOver(false)
    setMessage(t('more', { n: task.price - sum(now.map((p) => p.coin)) }))
  }

  /** Press on a purse coin: drag it to the counter, or just tap and it hops there by itself. */
  const press = (coin: Coin, from: number | null, slot: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (busy.current || held || solved || done || over) {
      if (over) {
        // Too much on the counter already: the squirrel reminds, gently.
        squirrel.current?.oops()
        setMessage(t('over', { n: task.price }))
      }
      return
    }
    e.preventDefault()
    const start = centre(e.currentTarget)
    const offset = { x: e.clientX - start.x, y: e.clientY - start.y }
    let pos = start
    let moved = false
    sound.tap()
    const place = (p: Point) => {
      pos = p
      if (ghost.current) ghost.current.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(1.15)`
    }
    place(start)
    setHeld({ coin, from, slot })
    const move = (ev: PointerEvent) => {
      const p = { x: ev.clientX - offset.x, y: ev.clientY - offset.y }
      if (Math.hypot(p.x - start.x, p.y - start.y) > 12) moved = true
      place(p)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      const el = ghost.current
      if (!el) return setHeld(null)
      const r = counter.current?.getBoundingClientRect()
      const near = r && pos.y < r.bottom + 60 && pos.y > r.top - 220 && pos.x > r.left - 40 && pos.x < r.right + 40
      busy.current = true
      if (!moved || near) {
        fly(el, pos, counterSpot(), 320, moved ? 30 : 90, () => {
          setHeld(null)
          busy.current = false
          land(coin, from)
        })
        return
      }
      // Dropped somewhere else: back into the purse.
      fly(el, pos, start, 260, 20, () => {
        setHeld(null)
        busy.current = false
      })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  /** Tap a coin on the counter to take it back. */
  const takeBack = (key: number) => {
    if (solved || done || busy.current) return
    sound.tap()
    const now = paid.filter((p) => p.key !== key)
    setPaid(now)
    const left = task.price - sum(now.map((p) => p.coin))
    if (left >= 0) {
      setOver(false)
      setMessage(left === 0 ? t('say', { n: task.price }) : t('more', { n: left }))
    }
  }
  // Taking back down to exactly the price also pays it.
  useEffect(() => {
    if (!over && !solved && !done && paid.length && total === task.price && !busy.current) {
      busy.current = true
      finishRound(true)
      slipped.current = false
    }
  }, [over, solved, done, paid, total, task.price, finishRound])

  const used = new Set(paid.map((p) => p.from))
  const purse = task.purse
    ? task.purse.map((coin, i) => ({ coin, from: i as number | null, gone: used.has(i) || held?.from === i }))
    : spec.coins.map((coin) => ({ coin, from: null as number | null, gone: false }))

  const poke = () => {
    squirrel.current?.tickle()
    ;[880, 990, 1180].forEach((f, i) => sound.tone(f, 0.06, 'triangle', 0.1, i * 0.07))
  }
  const pokeCustomer = () => {
    customer.current?.tickle()
    ;[660, 780, 700, 880].forEach((f, i) => sound.tone(f, 0.07, 'triangle', 0.1, i * 0.08))
  }

  const Snack = SNACK_ART[task.snack]
  const slotW = (l.paid.w - 10) / Math.max(4, paid.length)
  return (
    <div className="scene asl">
      <div className="asl-room" ref={room}>
        <svg className="asl-svg" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`}>
          <ShopBack l={l} />
          <g transform={`translate(${l.keeper.x} ${l.keeper.feet}) scale(${l.keeper.scale})`}>
            <Squirrel ref={squirrel} onPoke={poke} />
          </g>
          <ShopFront l={l} />
          <rect ref={counter} x={l.stall.x0} y={l.counterTop - 60 * l.k} width={l.stall.w} height={70 * l.k} fill="transparent" pointerEvents="none" />
          <PriceTag x={l.tag.x} y={l.tag.y} k={l.tag.k} price={task.price} />
          <g key={round} ref={snackEl} className="asl-pop" transform={`translate(${l.snack.x} ${l.snack.y}) scale(${l.snack.scale})`} visibility={snackGone ? 'hidden' : 'visible'}>
            <Snack />
          </g>
          {/* The coins paid so far, in a row on the counter: tap one to take it back. */}
          {paid.map((p, i) => (
            <g
              key={p.key}
              className={`asl-paid${over ? ' asl-wobble' : ''}`}
              transform={`translate(${l.paid.x + slotW * (i + 0.5)} ${l.paid.y}) scale(${l.paid.k})`}
              onPointerDown={() => takeBack(p.key)}
              role="button"
              aria-label={t('back', { n: p.coin })}
            >
              <g className="asl-drop">
                <AcornCoin value={p.coin} />
              </g>
            </g>
          ))}
          <g transform={`translate(${l.customer.x} ${l.customer.feet}) scale(${l.customer.scale})`}>
            <LiveMonster ref={customer} skin={skin} enterFrom={0} onPoke={pokeCustomer} />
          </g>
        </svg>
      </div>
      <StagePips done={sold} total={STAGE} label={t('soldOf', { n: sold, total: STAGE })} />
      <div className="fml-task">
        <p key={message} role="status" aria-live="polite">
          {message}
        </p>
        <button className="fml-listen" aria-label={t('listen')} onPointerDown={() => speak(message, locale, true)}>
          <svg viewBox="-16 -16 32 32" aria-hidden focusable="false">
            <path d="M-13 -5 H-6 L3 -13 V13 L-6 5 H-13Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M8 -6 q5 6 0 12 M12 -11 q9 11 0 22" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <SceneTray hidden={done}>
        <div className="asl-purse" ref={purseEl}>
          {purse.map(({ coin, from, gone }, n) => (
            <button
              key={`${round}-${n}`}
              className={`asl-coin asl-c${coin}${gone ? ' asl-gone' : ''}`}
              disabled={gone || done}
              aria-label={t('coin', { n: coin })}
              onPointerDown={(e) => press(coin, from, n, e)}
              onClick={(e) => {
                if (e.detail === 0 && !busy.current && !held && !over && !solved) land(coin, from)
              }}
            >
              <CoinSvg value={coin} />
            </button>
          ))}
        </div>
      </SceneTray>
      <div ref={ghost} className="asl-ghost" style={{ visibility: held ? 'visible' : 'hidden' }} aria-hidden>
        {held && <CoinSvg value={held.coin} />}
      </div>
      <div ref={snackGhost} className="asl-snack-ghost" style={{ visibility: 'hidden' }} aria-hidden>
        <svg viewBox="-60 -110 120 120">
          <Snack />
        </svg>
      </div>
    </div>
  )
}

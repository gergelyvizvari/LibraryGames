import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocale } from '../../i18n'
import { useSize, useTimeouts } from '../../kit/hooks'
import { makeRng } from '../../kit/random'
import { SceneTray, StagePips } from '../../kit/scene'
import { sound, vibrate } from '../../kit/sound'
import type { GameProps } from '../../kit/types'
import { sceneLayout } from './layout'
import { LiveMonster, type MonsterApi } from '../../kit/monster/LiveMonster'
import { STAGE, canFinish, makeMonster, pointsFor } from './logic'
import { Cookie, Room, skins } from './Room'
import { speak, stopSpeaking } from '../../kit/voice'

type Point = { x: number; y: number }

const still = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Moves `el` (fixed, centred on its point) from `a` to `b` along a little arc, shrinking a bit, then calls `done`. */
function fly(el: HTMLElement, a: Point, b: Point, ms: number, arc: number, shrink: number, done: () => void, spin = 200) {
  if (still()) {
    done()
    return () => {}
  }
  const start = performance.now()
  let raf = 0
  const frame = (now: number) => {
    const k = Math.min(1, (now - start) / ms)
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
    const x = a.x + (b.x - a.x) * e
    const y = a.y + (b.y - a.y) * e - Math.sin(Math.PI * k) * arc
    el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${k * spin}deg) scale(${1 - shrink * e})`
    if (k < 1) raf = requestAnimationFrame(frame)
    else done()
  }
  raf = requestAnimationFrame(frame)
  return () => cancelAnimationFrame(raf)
}

const centre = (el: Element): Point => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

export default function FeedMonsterLive({ level, seed, t, onFinish }: GameProps) {
  const locale = useLocale()
  const rng = useRef(makeRng(seed)).current
  const [monster, setMonster] = useState(() => makeMonster(rng, level))
  /** Counts every monster that came in, so each one gets fresh colours and hops in anew. */
  const [arrival, setArrival] = useState(0)
  const [eaten, setEaten] = useState<number[]>([])
  const [message, setMessage] = useState(() => t('feed', { n: monster.target }))
  const [fed, setFed] = useState(0)
  const [over, setOver] = useState(false)
  /** The cookie in the air (dragged or flying), and which plate cookie it came from. */
  const [held, setHeld] = useState<{ n: number; from: number } | null>(null)
  const [demo, setDemo] = useState(false)
  const stats = useRef({ score: 0, clean: 0, tries: 0, combo: 0 })
  const busy = useRef(false)
  const lastAction = useRef(0)
  /** The hand has shown how at least once. */
  const shown = useRef(false)
  const api = useRef<MonsterApi>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const hand = useRef<HTMLDivElement>(null)
  const plate = useRef<HTMLDivElement>(null)
  const [room, size] = useSize<HTMLDivElement>()
  const later = useTimeouts()
  const layout = sceneLayout(size.w, size.h)
  const need = monster.target - eaten.reduce((a, c) => a + c, 0)

  // The monster says every new line out loud: no reading needed.
  useEffect(() => {
    speak(message, locale)
  }, [message, locale])
  useEffect(() => stopSpeaking, [])

  // Eyes follow the finger (or the mouse) anywhere on the screen.
  useEffect(() => {
    const move = (e: PointerEvent) => api.current?.look({ x: e.clientX, y: e.clientY })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', move)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', move)
    }
  }, [])

  const nextMonster = () => {
    const m = makeMonster(rng, level)
    setMonster(m)
    setArrival((n) => n + 1)
    setEaten([])
    setMessage(t('feed', { n: m.target }))
    busy.current = false
    lastAction.current = performance.now()
  }

  /** A cookie reached the mouth. */
  const swallow = (b: number) => {
    const s = stats.current
    const now = [...eaten, b]
    setEaten(now)
    const rest = need - b
    const full = 1 - rest / monster.target
    api.current?.eat(full)
    ;[0, 0.12, 0.24].forEach((d, i) => sound.tone(190 + i * 30, 0.06, 'square', 0.08, d))
    vibrate(15)
    if (rest > 0) {
      if (canFinish(rest, monster.blocks)) {
        setMessage(t('more', { n: rest }))
      } else {
        // Can't be filled any more (only on harder levels without a 1): a fresh monster comes instead.
        busy.current = true
        s.tries++
        s.combo = 0
        setMessage(t('stuck'))
        later(() => api.current?.leave(nextMonster), 1100)
      }
      return
    }
    busy.current = true
    s.tries++
    s.combo++
    const smart = now.length <= monster.best
    if (smart) s.clean++
    s.score += pointsFor(monster, now.length, s.combo)
    const count = fed + 1
    later(() => {
      setFed(count)
      api.current?.happy()
      sound.good(s.combo)
      later(() => sound.tone(140, 0.25, 'sawtooth', 0.05), 450)
      if (count < STAGE) {
        setMessage(smart ? t('smart') : t('yum'))
        later(() => api.current?.leave(nextMonster), 1700)
        return
      }
      setOver(true)
      setMessage(t('allFed'))
      onFinish({ score: s.score, accuracy: s.clean / Math.max(1, s.tries) })
    }, 650)
  }

  /** Sends the held cookie into the mouth, or bounces it back when it is too much. */
  const deliver = (b: number, from: Point) => {
    const el = ghost.current
    const mouth = api.current?.mouth()
    if (!el || !mouth) return
    busy.current = true
    if (b > need) {
      const s = stats.current
      s.tries++
      s.combo = 0
      fly(el, from, { x: mouth.x, y: mouth.y + 30 }, 260, 40, 0.2, () => {
        api.current?.yuck()
        sound.bad()
        vibrate(40)
        setMessage(t('tooMuch', { n: need }))
        const home = homeOf(b)
        fly(el, { x: mouth.x, y: mouth.y + 30 }, home, 420, 90, 0, () => {
          setHeld(null)
          busy.current = false
        })
      })
      return
    }
    api.current?.appetite(1)
    fly(el, from, mouth, 300, 50, 0.65, () => {
      setHeld(null)
      busy.current = false
      swallow(b)
    })
  }

  const homeOf = (b: number): Point => {
    const btn = plate.current?.querySelector(`[data-n="${b}"]`)
    return btn ? centre(btn) : { x: window.innerWidth / 2, y: window.innerHeight - 60 }
  }

  /** Press on a plate cookie: drag it to the mouth, or just tap and it hops there by itself. */
  const press = (b: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (over || busy.current || held) return
    e.preventDefault()
    lastAction.current = performance.now()
    setDemo(false)
    const start = centre(e.currentTarget)
    const offset = { x: e.clientX - start.x, y: e.clientY - start.y }
    let pos = start
    let moved = false
    sound.tap()
    const place = (p: Point) => {
      pos = p
      if (ghost.current) ghost.current.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(1.12) rotate(${(p.x - start.x) * 0.05}deg)`
      const mouth = api.current?.mouth()
      if (mouth) api.current?.appetite(Math.max(0, 1 - Math.hypot(p.x - mouth.x, p.y - mouth.y) / 300))
    }
    place(start)
    setHeld({ n: b, from: b })
    const move = (ev: PointerEvent) => {
      const p = { x: ev.clientX - offset.x, y: ev.clientY - offset.y }
      if (Math.hypot(p.x - start.x, p.y - start.y) > 12) moved = true
      place(p)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      lastAction.current = performance.now()
      const mouth = api.current?.mouth()
      const near = mouth && Math.hypot(pos.x - mouth.x, pos.y - mouth.y) < 150
      if (!moved || near) {
        deliver(b, pos)
        return
      }
      // Dropped somewhere else: it rolls back onto the plate.
      api.current?.appetite(0)
      const el = ghost.current
      if (!el) return setHeld(null)
      busy.current = true
      fly(el, pos, start, 260, 20, 0, () => {
        setHeld(null)
        busy.current = false
      })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  // The hand shows how once, on the very first monster, and again only when nobody has touched anything for a
  // long while: a reminder, not a nag.
  useEffect(() => {
    lastAction.current = performance.now()
    const id = window.setInterval(() => {
      const quiet = performance.now() - lastAction.current
      if (!busy.current && !held && !over && quiet > (fed === 0 && arrival === 0 && !shown.current ? 1800 : 15000)) setDemo(true)
    }, 500)
    return () => window.clearInterval(id)
  }, [arrival, fed, held, over])

  const showHand = useCallback(() => {
    const el = hand.current
    const mouth = api.current?.mouth()
    // Show the biggest cookie that still fits.
    const fits = monster.blocks.filter((b) => b <= need)
    const btn = fits.length ? plate.current?.querySelector(`[data-n="${fits[fits.length - 1]}"]`) : null
    if (!el || !mouth || !btn) return () => {}
    const from = centre(btn)
    let stop = () => {}
    let alive = true
    // Twice in a row, then it waits.
    let passes = 2
    const loop = () => {
      if (!alive || passes-- <= 0) return
      shown.current = true
      el.style.opacity = '1'
      stop = fly(
        el,
        from,
        { x: mouth.x + 10, y: mouth.y + 20 },
        1300,
        30,
        -0.05,
        () => {
          el.style.opacity = '0'
          if (alive) window.setTimeout(loop, 700)
        },
        0,
      )
    }
    loop()
    return () => {
      alive = false
      stop()
      el.style.opacity = '0'
    }
  }, [monster, need])

  useEffect(() => {
    if (!demo) return
    const stopHand = showHand()
    const end = window.setTimeout(() => setDemo(false), 6000)
    return () => {
      stopHand()
      window.clearTimeout(end)
      lastAction.current = performance.now()
    }
  }, [demo, showHand])

  const poke = () => {
    if (held) return
    api.current?.tickle()
    ;[660, 780, 700, 880].forEach((f, i) => sound.tone(f, 0.07, 'triangle', 0.1, i * 0.08))
  }

  const skin = skins[arrival % skins.length]
  return (
    <div className="scene fml">
      <div className="fml-room" ref={room}>
        <Room w={size.w} h={size.h} layout={layout}>
          <LiveMonster key={arrival} ref={api} skin={skin} need={need} enterFrom={arrival === 0 ? 0 : size.w / layout.monster.scale} onPoke={poke} />
        </Room>
      </div>
      <StagePips done={fed} total={STAGE} label={t('fedOf', { n: fed, total: STAGE })} />
      <div className="fml-task">
        <p role="status" aria-live="polite">
          {message}
        </p>
        <button className="fml-listen" aria-label={t('listen')} onPointerDown={() => speak(message, locale, true)}>
          <svg viewBox="-16 -16 32 32" aria-hidden focusable="false">
            <path d="M-13 -5 H-6 L3 -13 V13 L-6 5 H-13Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M8 -6 q5 6 0 12 M12 -11 q9 11 0 22" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <SceneTray hidden={over}>
        <div className="fml-plate" ref={plate}>
          {monster.blocks.map((b) => (
            <button
              key={`${arrival}-${b}`}
              data-n={b}
              className={`fml-cookie${held?.from === b ? ' fml-cookie-gone' : ''}`}
              disabled={over}
              aria-label={t('cookie', { n: b })}
              onPointerDown={(e) => press(b, e)}
              onClick={(e) => {
                // Keyboard: Enter or Space feeds the cookie straight away.
                if (e.detail === 0 && !busy.current && !held) {
                  const p = centre(e.currentTarget)
                  if (ghost.current) ghost.current.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`
                  setHeld({ n: b, from: b })
                  requestAnimationFrame(() => deliver(b, p))
                }
              }}
            >
              <Cookie n={b} />
            </button>
          ))}
        </div>
      </SceneTray>
      <div ref={ghost} className="fml-ghost" style={{ visibility: held ? 'visible' : 'hidden' }} aria-hidden>
        {held && <Cookie n={held.n} />}
      </div>
      <div ref={hand} className="fml-hand" aria-hidden>
        {(() => {
          const fits = monster.blocks.filter((b) => b <= need)
          return fits.length ? <Cookie n={fits[fits.length - 1]} /> : null
        })()}
        <svg viewBox="0 0 40 48">
          <path
            d="M14 4c3 0 4 2 4 4v14l2-1c2-1 4 0 4 2l1-1c2-1 4 0 4 2l1-1c2-1 4 1 4 3v10c0 6-5 11-11 11h-3c-4 0-7-2-9-5L5 30c-1-2 0-4 2-4s3 1 4 2l1 2V8c0-2 1-4 2-4Z"
            fill="#fff"
            stroke="#33284a"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )
}

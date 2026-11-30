import { forwardRef, useEffect, useId, useImperativeHandle, useRef } from 'react'
import { INK } from '../../kit/monster/skins'

/**
 * The squirrel shopkeeper, drawn from parts like the monster: it breathes, blinks, watches your finger, flicks its
 * big tail, twitches its ears, nods at every coin, does a happy hop with paws up when the price is right, and tilts
 * its head with a little "oops" when there is too much on the counter. One animation loop writes the transforms.
 * Units: the squirrel's own, feet at 0,0, the ear tips about 330 up.
 */

interface Spring {
  x: number
  v: number
  t: number
}
const spring = (x = 0): Spring => ({ x, v: 0, t: x })
function step(s: Spring, k: number, d: number, dt: number) {
  s.v += (k * (s.t - s.x) - d * s.v) * dt
  s.x += s.v * dt
}

export const FUR = { body: '#d9823f', light: '#eea65f', dark: '#a85a26', cream: '#fbe6c4', creamDark: '#efcf9e', apron: '#5fae78', apronDark: '#3f8a58', inner: '#f3a2a6' }

const HEAD_Y = -214
const EYES = [-31, 31]
const EYE_Y = -222
const EYE_R = 21

const line = (width: number, color = INK) => ({ fill: 'none', stroke: color, strokeWidth: width, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const })

export interface SquirrelApi {
  look: (p: { x: number; y: number } | null) => void
  /** A coin came onto the counter: a little nod, eyes on the coin. */
  nod: () => void
  /** Exactly right: happy hop, paws up, sparkles. */
  happy: () => void
  /** Too much: head tilt, "oops" face, paws up a little. */
  oops: () => void
  /** Poked: a giggle and a tail swish. */
  tickle: () => void
}

type Face = 'open' | 'happy' | 'oops' | 'giggle'

interface Spark {
  el: SVGElement
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

export const Squirrel = forwardRef<SquirrelApi, { onPoke: () => void }>(function Squirrel({ onPoke }, api) {
  const uid = useId().replace(/:/g, '')
  const root = useRef<SVGGElement>(null)
  const body = useRef<SVGGElement>(null)
  const head = useRef<SVGGElement>(null)
  const tail = useRef<SVGGElement>(null)
  const tailTip = useRef<SVGGElement>(null)
  const ears = useRef<(SVGGElement | null)[]>([])
  const arms = useRef<(SVGGElement | null)[]>([])
  const pupils = useRef<(SVGGElement | null)[]>([])
  const lids = useRef<(SVGRectElement | null)[]>([])
  const fx = useRef<SVGGElement>(null)
  const faces = useRef<Record<Face, SVGGElement | null>>({ open: null, happy: null, oops: null, giggle: null })

  const m = useRef({
    t: 0,
    squash: spring(0),
    tilt: spring(0),
    nod: spring(0),
    tail: spring(0),
    lookX: spring(0),
    lookY: spring(0),
    lid: spring(0),
    armL: spring(0),
    armR: spring(0),
    earL: spring(0),
    earR: spring(0),
    jumpY: 0,
    jumpV: 0,
    jumps: 0,
    happy: 0,
    oops: 0,
    giggle: 0,
    blinkIn: 1.2,
    twitchIn: 2,
    target: null as { x: number; y: number } | null,
    face: 'open' as Face,
    sparks: [] as Spark[],
  })

  const setFace = (f: Face) => {
    m.current.face = f
    for (const [k, el] of Object.entries(faces.current)) el?.setAttribute('visibility', k === f ? 'visible' : 'hidden')
  }

  const sparkle = (n: number) => {
    const g = fx.current
    if (!g) return
    for (let i = 0; i < n; i++) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      el.setAttribute('d', 'M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3Z')
      el.setAttribute('fill', i % 2 ? '#ffd65a' : '#fff3a8')
      g.append(el)
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2
      const v = 140 + Math.random() * 90
      m.current.sparks.push({ el, x: (Math.random() - 0.5) * 60, y: HEAD_Y - 60, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0 })
    }
  }

  useImperativeHandle(api, () => ({
    look: (p) => void (m.current.target = p),
    nod: () => {
      const s = m.current
      s.nod.v += 60
      s.tail.v += 3
    },
    happy: () => {
      const s = m.current
      s.happy = 1.5
      s.jumps = 2
      s.squash.v -= 3
      s.tail.v += 8
      setFace('happy')
      sparkle(8)
      window.setTimeout(() => m.current.face === 'happy' && setFace('open'), 1500)
    },
    oops: () => {
      const s = m.current
      s.oops = 1.1
      s.squash.v += 1.5
      setFace('oops')
      window.setTimeout(() => m.current.face === 'oops' && setFace('open'), 1100)
    },
    tickle: () => {
      const s = m.current
      if (s.face !== 'open') return
      s.giggle = 0.8
      s.tail.v += 10
      s.squash.v += 3
      setFace('giggle')
      window.setTimeout(() => m.current.face === 'giggle' && setFace('open'), 800)
    },
  }))

  useEffect(() => {
    setFace('open')
    const s = m.current
    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      s.t += dt
      const t = s.t

      if (s.jumps > 0 && s.jumpY === 0 && s.jumpV === 0) {
        s.jumpV = -520
        s.jumps--
      }
      if (s.jumpV !== 0 || s.jumpY < 0) {
        s.jumpV += 2400 * dt
        s.jumpY += s.jumpV * dt
        if (s.jumpY >= 0) {
          s.jumpY = 0
          s.jumpV = 0
          s.squash.v += 4
        }
      }
      step(s.squash, 300, 11, dt)
      const sq = s.squash.x + Math.sin(t * 2.1) * 0.015
      root.current?.setAttribute('transform', `translate(0 ${s.jumpY})`)
      body.current?.setAttribute('transform', `scale(${1 - sq * 0.6} ${1 + sq})`)

      if (s.happy > 0) s.happy = Math.max(0, s.happy - dt)
      if (s.oops > 0) s.oops = Math.max(0, s.oops - dt)
      if (s.giggle > 0) s.giggle = Math.max(0, s.giggle - dt)

      // Head: a nod for each coin, a tilt for "oops", a wiggle for a giggle.
      step(s.nod, 220, 14, dt)
      s.tilt.t = (s.oops > 0 ? 13 : 0) + Math.sin(t * 30) * 7 * s.giggle + Math.sin(t * 0.9) * 2
      step(s.tilt, 160, 12, dt)
      head.current?.setAttribute('transform', `rotate(${s.tilt.x} 0 ${HEAD_Y + 60}) translate(0 ${s.nod.x * 0.12})`)

      // The tail sways all the time and swishes on every event.
      s.tail.t = Math.sin(t * 1.6) * 3
      step(s.tail, 60, 5, dt)
      tail.current?.setAttribute('transform', `rotate(${s.tail.x} 46 -40)`)
      tailTip.current?.setAttribute('transform', `rotate(${s.tail.x * 1.6 + Math.sin(t * 1.6 + 0.8) * 4} 120 -250)`)

      // Ears twitch now and then.
      s.twitchIn -= dt
      if (s.twitchIn <= 0) {
        ;(Math.random() < 0.5 ? s.earL : s.earR).v += Math.random() < 0.5 ? 90 : -90
        s.twitchIn = 1.5 + Math.random() * 3
      }
      s.earL.t = s.oops > 0 ? -10 : 0
      s.earR.t = s.oops > 0 ? 10 : 0
      step(s.earL, 400, 12, dt)
      step(s.earR, 400, 12, dt)
      ears.current[0]?.setAttribute('transform', `rotate(${s.earL.x} -52 ${HEAD_Y - 40})`)
      ears.current[1]?.setAttribute('transform', `rotate(${s.earR.x} 52 ${HEAD_Y - 40})`)

      // Eyes on the finger or the coin.
      let lx = Math.sin(t * 0.7) * 0.4
      let ly = Math.sin(t * 0.5) * 0.2
      if (s.target && root.current && typeof root.current.getScreenCTM === 'function' && typeof DOMPoint !== 'undefined') {
        const ctm = root.current.getScreenCTM()
        if (ctm) {
          const p = new DOMPoint(s.target.x, s.target.y).matrixTransform(ctm.inverse())
          const dx = p.x
          const dy = p.y - EYE_Y
          const d = Math.max(Math.hypot(dx, dy), 110)
          lx = dx / d
          ly = dy / d
        }
      }
      s.lookX.t = lx
      s.lookY.t = ly
      step(s.lookX, 160, 16, dt)
      step(s.lookY, 160, 16, dt)
      pupils.current.forEach((p) => p?.setAttribute('transform', `translate(${s.lookX.x * 6} ${s.lookY.x * 6})`))

      s.blinkIn -= dt
      if (s.blinkIn <= 0) {
        s.lid.t = 1
        if (s.blinkIn < -0.11) {
          s.lid.t = 0
          s.blinkIn = 2 + Math.random() * 3
        }
      }
      step(s.lid, 900, 40, dt)
      const lid = Math.max(0, Math.min(1, s.lid.x))
      lids.current.forEach((l) => l?.setAttribute('transform', `scale(1 ${lid})`))

      // Paws: up and waving when happy, up a little for "oops", else resting on the counter with a soft swing.
      let l = Math.sin(t * 2.1) * 3
      let r = -l
      if (s.happy > 0) {
        l = 125 + Math.sin(t * 15) * 14
        r = -125 - Math.sin(t * 15) * 14
      } else if (s.oops > 0) {
        l = 55 + Math.sin(t * 20) * 8
        r = -55 - Math.sin(t * 20) * 8
      }
      s.armL.t = l
      s.armR.t = r
      step(s.armL, 140, 12, dt)
      step(s.armR, 140, 12, dt)
      arms.current[0]?.setAttribute('transform', `rotate(${s.armL.x} -50 -128)`)
      arms.current[1]?.setAttribute('transform', `rotate(${s.armR.x} 50 -128)`)

      s.sparks = s.sparks.filter((p) => {
        p.life += dt
        p.vy += 260 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        const k = 1 - p.life / 1.1
        p.el.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.life * 200}) scale(${0.5 + k})`)
        p.el.setAttribute('opacity', String(Math.max(0, Math.min(1, k * 1.6))))
        if (p.life < 1.1) return true
        p.el.remove()
        return false
      })

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      for (const p of s.sparks) p.el.remove()
      s.sparks = []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <g ref={root}>
      <g ref={body}>
        <g onPointerDown={onPoke} style={{ cursor: 'pointer' }}>
          {/* The big tail, curling up behind. */}
          <g ref={tail}>
            <path
              d="M40 -40 C112 -40 150 -110 140 -180 C132 -236 92 -262 104 -300 C116 -336 176 -330 184 -284 C196 -222 196 -120 150 -60 C120 -20 70 -6 30 -16Z"
              fill={FUR.body}
            />
            <path d="M58 -46 C120 -56 150 -120 146 -180 C142 -230 120 -262 132 -290 C150 -316 176 -300 176 -270 C178 -200 172 -120 132 -72 C110 -46 84 -40 58 -46Z" fill={FUR.light} opacity="0.75" />
            <g ref={tailTip}>
              <path d="M104 -300 C96 -330 120 -352 150 -346 C176 -340 190 -318 184 -284 C172 -306 150 -318 130 -310 C118 -305 108 -304 104 -300Z" fill={FUR.dark} opacity="0.55" />
            </g>
            <path d="M150 -120 q14 -20 8 -44 M160 -200 q10 -22 0 -46" {...line(5, FUR.dark)} opacity="0.4" />
          </g>

          {/* Feet. */}
          <ellipse cx="-30" cy="-6" rx="30" ry="12" fill={FUR.dark} />
          <ellipse cx="30" cy="-6" rx="30" ry="12" fill={FUR.dark} />

          {/* Body, belly and apron. */}
          <path d="M-62 -12 C-76 -50 -74 -110 -56 -140 C-40 -164 40 -164 56 -140 C74 -110 76 -50 62 -12 C40 4 -40 4 -62 -12Z" fill={FUR.body} />
          <path d="M-36 -14 C-48 -48 -46 -104 -30 -132 C-14 -148 14 -148 30 -132 C46 -104 48 -48 36 -14 C20 -4 -20 -4 -36 -14Z" fill={FUR.cream} />
          <path d="M-44 -116 L44 -116 L50 -24 C30 -10 -30 -10 -50 -24Z" fill={FUR.apron} />
          <path d="M-44 -116 L-34 -150 M44 -116 L34 -150" {...line(7, FUR.apronDark)} />
          <rect x="-22" y="-84" width="44" height="34" rx="9" fill={FUR.apronDark} opacity="0.55" />
          <g transform="translate(0 -66) scale(0.62)">
            <path d="M-14 -4 C-14 18 0 28 0 28 C0 28 14 18 14 -4Z" fill="#c98f47" />
            <path d="M-17 -4 C-17 -16 17 -16 17 -4 C10 -1 -10 -1 -17 -4Z" fill="#7a4a24" />
            <path d="M0 -14 l2 -7" {...line(4, '#7a4a24')} />
          </g>
          <path d="M-50 -24 C-30 -10 30 -10 50 -24" {...line(4, FUR.apronDark)} />

          {/* Paws: shoulder to paw, resting forward. */}
          <g ref={(el) => void (arms.current[0] = el)}>
            <path d="M-50 -128 Q-70 -96 -46 -74" {...line(24, FUR.body)} />
            <circle cx="-44" cy="-72" r="14" fill={FUR.light} />
          </g>
          <g ref={(el) => void (arms.current[1] = el)}>
            <path d="M50 -128 Q70 -96 46 -74" {...line(24, FUR.body)} />
            <circle cx="44" cy="-72" r="14" fill={FUR.light} />
          </g>

          {/* Head. */}
          <g ref={head}>
            {[-1, 1].map((sd, i) => (
              <g key={sd} ref={(el) => void (ears.current[i] = el)}>
                <path d={`M${sd * 38} ${HEAD_Y - 42} C${sd * 40} ${HEAD_Y - 96} ${sd * 66} ${HEAD_Y - 118} ${sd * 74} ${HEAD_Y - 120} C${sd * 86} ${HEAD_Y - 96} ${sd * 84} ${HEAD_Y - 60} ${sd * 72} ${HEAD_Y - 34}Z`} fill={FUR.body} />
                <path d={`M${sd * 48} ${HEAD_Y - 46} C${sd * 50} ${HEAD_Y - 80} ${sd * 62} ${HEAD_Y - 96} ${sd * 68} ${HEAD_Y - 100} C${sd * 74} ${HEAD_Y - 80} ${sd * 72} ${HEAD_Y - 58} ${sd * 66} ${HEAD_Y - 42}Z`} fill={FUR.inner} />
                <path d={`M${sd * 62} ${HEAD_Y - 112} C${sd * 58} ${HEAD_Y - 136} ${sd * 70} ${HEAD_Y - 150} ${sd * 80} ${HEAD_Y - 152} C${sd * 76} ${HEAD_Y - 140} ${sd * 90} ${HEAD_Y - 134} ${sd * 88} ${HEAD_Y - 120} C${sd * 86} ${HEAD_Y - 112} ${sd * 70} ${HEAD_Y - 106} ${sd * 62} ${HEAD_Y - 112}Z`} fill={FUR.dark} />
              </g>
            ))}
            <path
              d={`M-84 ${HEAD_Y + 18} C-96 ${HEAD_Y - 20} -86 ${HEAD_Y - 62} -50 ${HEAD_Y - 72} C-20 ${HEAD_Y - 80} 20 ${HEAD_Y - 80} 50 ${HEAD_Y - 72} C86 ${HEAD_Y - 62} 96 ${HEAD_Y - 20} 84 ${HEAD_Y + 18} L94 ${HEAD_Y + 30} L76 ${HEAD_Y + 34} C56 ${HEAD_Y + 60} -56 ${HEAD_Y + 60} -76 ${HEAD_Y + 34} L-94 ${HEAD_Y + 30}Z`}
              fill={FUR.body}
            />
            <path d={`M-64 ${HEAD_Y - 40} C-50 ${HEAD_Y - 64} -10 ${HEAD_Y - 72} 10 ${HEAD_Y - 70} C-20 ${HEAD_Y - 60} -48 ${HEAD_Y - 40} -54 ${HEAD_Y - 14}Z`} fill={FUR.light} opacity="0.6" />
            {/* Muzzle. */}
            <ellipse cx="0" cy={HEAD_Y + 26} rx="40" ry="28" fill={FUR.cream} />
            <ellipse cx="-30" cy={HEAD_Y + 8} rx="26" ry="20" fill={FUR.cream} />
            <ellipse cx="30" cy={HEAD_Y + 8} rx="26" ry="20" fill={FUR.cream} />

            <g ref={(el) => void (faces.current.open = el)}>
              {EYES.map((x, i) => (
                <g key={x}>
                  <clipPath id={`${uid}-eye-${i}`}>
                    <circle cx={x} cy={EYE_Y} r={EYE_R} />
                  </clipPath>
                  <circle cx={x} cy={EYE_Y} r={EYE_R} fill="#fff" />
                  <g ref={(el) => void (pupils.current[i] = el)}>
                    <circle cx={x + 1} cy={EYE_Y + 2} r={EYE_R * 0.7} fill={INK} />
                    <circle cx={x - 5} cy={EYE_Y - 5} r={EYE_R * 0.3} fill="#fff" />
                    <circle cx={x + 7} cy={EYE_Y + 8} r={EYE_R * 0.13} fill="#fff" />
                  </g>
                  <g clipPath={`url(#${uid}-eye-${i})`}>
                    <g transform={`translate(0 ${EYE_Y - EYE_R})`}>
                      <rect ref={(el) => void (lids.current[i] = el)} x={x - EYE_R - 2} y="0" width={EYE_R * 2 + 4} height={EYE_R * 2 + 2} fill={FUR.body} />
                    </g>
                  </g>
                </g>
              ))}
              <path d={`M8 ${HEAD_Y + 34} q-8 8 -16 0`} {...line(4)} />
            </g>
            <g ref={(el) => void (faces.current.happy = el)} visibility="hidden">
              <path d={`M-48 ${EYE_Y + 4} q17 -20 34 0 M14 ${EYE_Y + 4} q17 -20 34 0`} {...line(6)} />
              <path d={`M-16 ${HEAD_Y + 30} q16 22 32 0Z`} fill={INK} />
              <path d={`M-8 ${HEAD_Y + 40} q8 8 16 0`} fill="#f08aa6" />
            </g>
            <g ref={(el) => void (faces.current.giggle = el)} visibility="hidden">
              <path d={`M-46 ${EYE_Y - 8} l18 8 l-18 8 M46 ${EYE_Y - 8} l-18 8 l18 8`} {...line(5)} />
              <path d={`M-14 ${HEAD_Y + 30} q14 20 28 0Z`} fill={INK} />
            </g>
            <g ref={(el) => void (faces.current.oops = el)} visibility="hidden">
              {EYES.map((x) => (
                <g key={x}>
                  <circle cx={x} cy={EYE_Y} r={EYE_R} fill="#fff" />
                  <circle cx={x} cy={EYE_Y + 2} r={EYE_R * 0.55} fill={INK} />
                  <circle cx={x - 4} cy={EYE_Y - 3} r={EYE_R * 0.22} fill="#fff" />
                </g>
              ))}
              <path d={`M-48 ${EYE_Y - 30} l26 6 M48 ${EYE_Y - 30} l-26 6`} {...line(5, FUR.dark)} />
              <ellipse cx="0" cy={HEAD_Y + 38} rx="7" ry="8" fill={INK} />
            </g>
            {/* Nose, teeth (hidden by a smile line in the open face), cheeks. */}
            <path d={`M-9 ${HEAD_Y + 14} Q0 ${HEAD_Y + 8} 9 ${HEAD_Y + 14} Q0 ${HEAD_Y + 26} -9 ${HEAD_Y + 14}Z`} fill={INK} />
            <path d={`M0 ${HEAD_Y + 20} v10 M0 ${HEAD_Y + 30} q-10 8 -18 0 M0 ${HEAD_Y + 30} q10 8 18 0`} {...line(4)} />
            <rect x="-7" y={HEAD_Y + 33} width="14" height="11" rx="3" fill="#fff" stroke={INK} strokeWidth="2" />
            <path d={`M0 ${HEAD_Y + 33} v11`} stroke={INK} strokeWidth="1.5" />
            <ellipse cx="-56" cy={HEAD_Y + 16} rx="13" ry="10" fill="#f08aa6" opacity="0.7" />
            <ellipse cx="56" cy={HEAD_Y + 16} rx="13" ry="10" fill="#f08aa6" opacity="0.7" />
          </g>
        </g>
      </g>
      <g ref={fx} pointerEvents="none" />
    </g>
  )
})

import { forwardRef, useEffect, useId, useImperativeHandle, useRef } from 'react'
import { INK, type Skin } from './skins'

/**
 * The monster, drawn from parts so every part moves on its own: it breathes, blinks, follows your finger with its
 * eyes, opens its mouth when a cookie comes close, chomps, bulges its cheeks, hops in and out, giggles when poked.
 * All the motion runs in one animation loop that writes transforms straight onto the SVG, so React only renders
 * when the monster's colours or its number change. Units are the monster's own: feet at 0,0, about 264 tall.
 */

/** A damped spring: `x` chases `t`. */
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

const BODY =
  'M-78 -10C-94.3 -23 -96 -48.7 -98 -72C-100 -95.3 -97.3 -127.7 -90 -150C-82.7 -172.3 -69 -193.7 -54 -206C-39 -218.3 -18 -224 0 -224C18 -224 39 -218.3 54 -206C69 -193.7 82.7 -172.3 90 -150C97.3 -127.7 100 -95.3 98 -72C96 -48.7 94.3 -23 78 -10C61.7 3 26 6 0 6C-26 6 -61.7 3 -78 -10Z'
const BODY_SHADE =
  'M30 -218C31.3 -224.7 59.7 -203 70 -190C80.3 -177 87.3 -159.7 92 -140C96.7 -120.3 100.3 -93.7 98 -72C95.7 -50.3 87.7 -22.3 78 -10C68.3 2.3 42 12 40 2C38 -8 62.3 -44.7 66 -70C69.7 -95.3 68 -125.3 62 -150C56 -174.7 28.7 -211.3 30 -218Z'
const SPECKS = [[-59.9, -211.4, 3.6], [-19.4, -192.7, 3.4], [5.7, -206.6, 2.5], [-6.5, -186.9, 2.8], [-33.4, -201, 2.6], [-16, -200.5, 3.5], [35.8, -195.9, 2.7], [17.1, -207.7, 2.2], [-47.8, -200.1, 4]]

/** Where the mouth's middle is, in the monster's units. Cookies fly here. */
export const MOUTH = { x: 0, y: -108 }
const EYES = [-32, 32]
const EYE_Y = -164
const EYE_R = 27

/** The mouth as one closed shape: `o` 0 is a closed smile, 1 is wide open. */
function mouthPath(o: number) {
  const w = 30 + 4 * o
  const y0 = -124 + 6 * o
  const top = y0 + 10 - 34 * o
  const bottom = y0 + 46 + 44 * o
  return `M${-w} ${y0} Q0 ${top} ${w} ${y0} Q0 ${bottom} ${-w} ${y0}Z`
}

/** How high the upper lip is at `x` for an opening of `o`: the fang hangs from there. */
function upperLip(x: number, o: number) {
  const w = 30 + 4 * o
  const y0 = -124 + 6 * o
  const top = y0 + 10 - 34 * o
  const k = (x + w) / (2 * w)
  return y0 + 2 * k * (1 - k) * (top - y0)
}

const line = (width: number, color = INK) => ({ fill: 'none', stroke: color, strokeWidth: width, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const })

export interface MonsterApi {
  /** Look at this point (client pixels), or wander when null. */
  look: (p: { x: number; y: number } | null) => void
  /** 0..1: how close a cookie is; opens the mouth and lifts the arms. */
  appetite: (a: number) => void
  /** A cookie went in: chomp, crumbs, puffed cheeks. `full` is 0..1, how full it now is. */
  eat: (full: number) => void
  /** Too much: shakes its head, tongue out. */
  yuck: () => void
  /** Full: happy jumps, hearts, arms up. */
  happy: () => void
  /** Poked: a giggle and a wiggle. */
  tickle: () => void
  /** Hop away to the left, then call `done`. */
  leave: (done: () => void) => void
  /** The mouth's centre in client pixels. */
  mouth: () => { x: number; y: number } | null
}

type Face = 'open' | 'happy' | 'yuck' | 'giggle'

interface Particle {
  el: SVGElement
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  spin: number
  grav: number
}

export const LiveMonster = forwardRef<
  MonsterApi,
  {
    skin: Skin
    /** The number on its belly; 0 shows a heart, left out shows a plain belly. */
    need?: number
    /** How far right (in its own units) it starts and hops in from; 0 stands still. */
    enterFrom: number
    onPoke: () => void
  }
>(function LiveMonster(
  { skin, need, enterFrom, onPoke },
  api,
) {
  const uid = useId().replace(/:/g, '')
  const root = useRef<SVGGElement>(null)
  const body = useRef<SVGGElement>(null)
  const face = useRef<SVGGElement>(null)
  const pupils = useRef<(SVGGElement | null)[]>([])
  const lids = useRef<(SVGRectElement | null)[]>([])
  const mouth = useRef<SVGPathElement>(null)
  const mouthClip = useRef<SVGPathElement>(null)
  const tongue = useRef<SVGEllipseElement>(null)
  const fang = useRef<SVGPathElement>(null)
  const arms = useRef<(SVGGElement | null)[]>([])
  const cheeks = useRef<(SVGEllipseElement | null)[]>([])
  const belly = useRef<SVGGElement>(null)
  const horns = useRef<SVGGElement>(null)
  const shadow = useRef<SVGEllipseElement>(null)
  const fx = useRef<SVGGElement>(null)
  const faces = useRef<Record<Face, SVGGElement | null>>({ open: null, happy: null, yuck: null, giggle: null })

  // Everything that moves. Kept in a ref: the loop reads and writes it every frame.
  const m = useRef({
    x: spring(enterFrom),
    hop: 0,
    jumpY: 0,
    jumpV: 0,
    jumps: 0,
    squash: spring(0),
    tilt: spring(0),
    lookX: spring(0),
    lookY: spring(0),
    lid: spring(0),
    open: spring(0),
    appetite: 0,
    chomp: 0,
    cheek: spring(0),
    full: spring(0),
    armL: spring(0),
    armR: spring(0),
    shake: 0,
    giggle: 0,
    happy: 0,
    wave: enterFrom ? 1.6 : 0,
    blinkIn: 1.5,
    target: null as { x: number; y: number } | null,
    face: 'open' as Face,
    leaving: null as (() => void) | null,
    parts: [] as Particle[],
    t: 0,
  })

  const setFace = (f: Face) => {
    const s = m.current
    s.face = f
    for (const [k, el] of Object.entries(faces.current)) el?.setAttribute('visibility', k === f ? 'visible' : 'hidden')
  }

  /** Client pixels → the monster's own units (as it stands now, before squash and tilt). */
  const toLocal = (p: { x: number; y: number }) => {
    const ctm = screenCtm(root.current)
    if (!ctm) return null
    const pt = new DOMPoint(p.x, p.y).matrixTransform(ctm.inverse())
    return { x: pt.x, y: pt.y }
  }

  const burst = (kind: 'crumb' | 'heart' | 'drop', n: number, at: { x: number; y: number }) => {
    const g = fx.current
    if (!g) return
    for (let i = 0; i < n; i++) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', kind === 'heart' ? 'path' : 'circle')
      if (kind === 'heart') {
        el.setAttribute('d', 'M0 9 C-15 -1 -10 -13 0 -5 C10 -13 15 -1 0 9Z')
        el.setAttribute('fill', i % 2 ? '#f08aa6' : '#e2607e')
      } else if (kind === 'drop') {
        el.setAttribute('r', '5')
        el.setAttribute('fill', '#9fdcee')
      } else {
        el.setAttribute('r', String(3 + Math.random() * 4))
        el.setAttribute('fill', i % 3 ? '#d9a35a' : '#6b4031')
      }
      g.append(el)
      // Hearts float up; crumbs and drops spray sideways and fall.
      const a = kind === 'heart' ? -Math.PI / 2 + (Math.random() - 0.5) * 1.6 : Math.PI / 2 + (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.7)
      const speed = kind === 'heart' ? 90 + Math.random() * 60 : 90 + Math.random() * 120
      m.current.parts.push({
        el,
        x: at.x + (Math.random() - 0.5) * 20,
        y: at.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - (kind === 'heart' ? 0 : 140),
        life: 0,
        max: kind === 'heart' ? 1.4 : 0.8,
        spin: (Math.random() - 0.5) * 6,
        grav: kind === 'heart' ? -30 : 900,
      })
    }
  }

  useImperativeHandle(api, () => ({
    look: (p) => void (m.current.target = p),
    appetite: (a) => void (m.current.appetite = a),
    eat: (full) => {
      const s = m.current
      s.chomp = 0.75
      s.cheek.v += 9
      s.squash.v -= 3.2
      s.full.t = full
      s.appetite = 0
      burst('crumb', 9, { x: MOUTH.x, y: MOUTH.y + 6 })
    },
    yuck: () => {
      const s = m.current
      s.shake = 0.7
      s.squash.v += 2
      setFace('yuck')
      burst('drop', 3, { x: -60, y: -190 })
      window.setTimeout(() => m.current.face === 'yuck' && setFace('open'), 900)
    },
    happy: () => {
      const s = m.current
      s.happy = 1.6
      s.jumps = 2
      s.squash.v -= 4
      setFace('happy')
      burst('heart', 6, { x: 0, y: -230 })
    },
    tickle: () => {
      const s = m.current
      if (s.face !== 'open') return
      s.giggle = 0.9
      s.squash.v += 4
      setFace('giggle')
      window.setTimeout(() => m.current.face === 'giggle' && setFace('open'), 900)
    },
    leave: (done) => {
      const s = m.current
      s.x.t = -enterFromWidth(root.current)
      s.leaving = done
    },
    mouth: () => {
      const ctm = screenCtm(root.current)
      if (!ctm) return null
      const p = new DOMPoint(MOUTH.x, MOUTH.y + m.current.jumpY).matrixTransform(ctm)
      return { x: p.x, y: p.y }
    },
  }))

  useEffect(() => {
    setFace('open')
    const s = m.current
    s.x.t = 0
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (still) s.x.x = 0
    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      s.t += dt
      const t = s.t

      // Walking in or out: little hops while it moves.
      step(s.x, 26, 9, dt)
      const moving = Math.abs(s.x.t - s.x.x) > 6
      if (moving) s.hop += dt * 11
      else s.hop = 0
      const hopY = moving ? -Math.abs(Math.sin(s.hop)) * 26 : 0
      // The next monster starts hopping in while this one is still on its way out.
      if (s.leaving && s.x.x < s.x.t * 0.45) {
        const done = s.leaving
        s.leaving = null
        done()
      }

      // Jumps with gravity; landing squashes.
      if (s.jumps > 0 && s.jumpY === 0 && s.jumpV === 0) {
        s.jumpV = -620
        s.jumps--
      }
      if (s.jumpV !== 0 || s.jumpY < 0) {
        s.jumpV += 2600 * dt
        s.jumpY += s.jumpV * dt
        if (s.jumpY >= 0) {
          s.jumpY = 0
          s.jumpV = 0
          s.squash.v += 5
        }
      }

      step(s.squash, 320, 11, dt)
      const breathe = Math.sin(t * 2.2) * 0.018
      const sq = s.squash.x + breathe + (s.jumpV < 0 ? 0.06 : 0)
      const sx = 1 - sq * 0.7
      const sy = 1 + sq

      // Head shake for "too much", wiggle for a giggle, a lean while it walks.
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt)
      if (s.giggle > 0) s.giggle = Math.max(0, s.giggle - dt)
      s.tilt.t = (moving ? (s.x.t < s.x.x ? -6 : 6) : 0) + Math.sin(t * 34) * 9 * s.giggle
      step(s.tilt, 180, 12, dt)
      const headTurn = Math.sin(t * 28) * 11 * (s.shake / 0.7)

      root.current?.setAttribute('transform', `translate(${s.x.x} ${s.jumpY + hopY})`)
      body.current?.setAttribute('transform', `rotate(${s.tilt.x}) scale(${sx} ${sy})`)
      face.current?.setAttribute('transform', `rotate(${headTurn} 0 -140)`)
      const lift = -(s.jumpY + hopY) / 300
      shadow.current?.setAttribute('transform', `scale(${1 - lift * 0.8} 1)`)
      shadow.current?.setAttribute('opacity', String(0.35 - lift * 0.3))
      horns.current?.setAttribute('transform', `rotate(${Math.sin(t * 3) * 2 + s.squash.x * 30} 0 -200)`)

      // Eyes follow the finger or the cookie; otherwise they drift about.
      let lx = Math.sin(t * 0.7) * 0.4
      let ly = Math.sin(t * 0.53) * 0.2
      if (s.target) {
        const p = toLocal(s.target)
        if (p) {
          const dx = p.x - 0
          const dy = p.y - EYE_Y
          const dist = Math.hypot(dx, dy) || 1
          lx = dx / Math.max(dist, 120)
          ly = dy / Math.max(dist, 120)
        }
      }
      s.lookX.t = lx
      s.lookY.t = ly
      step(s.lookX, 160, 16, dt)
      step(s.lookY, 160, 16, dt)
      pupils.current.forEach((p) => p?.setAttribute('transform', `translate(${s.lookX.x * 8} ${s.lookY.x * 7})`))

      // Blinks: now and then, and always when it lands from a jump.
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

      // The mouth: chomping, or opening wide as a cookie comes near.
      let open: number
      if (s.chomp > 0) {
        s.chomp = Math.max(0, s.chomp - dt)
        open = Math.abs(Math.sin((0.75 - s.chomp) * Math.PI * 4)) * 0.75
        s.open.x = open
        s.open.v = 0
      } else {
        s.open.t = s.face === 'giggle' ? 0.55 : s.face === 'happy' ? 0.35 : s.face === 'yuck' ? 0.15 : s.appetite * 1
        step(s.open, 300, 18, dt)
        open = Math.max(0, s.open.x)
      }
      const d = mouthPath(Math.min(1.1, open))
      mouth.current?.setAttribute('d', d)
      mouthClip.current?.setAttribute('d', d)
      tongue.current?.setAttribute('transform', `translate(0 ${open * 26})`)
      const o = Math.min(1.1, open)
      fang.current?.setAttribute('transform', `translate(0 ${upperLip(-9.5, o) - upperLip(-9.5, 0)})`)

      // Cheeks puff while chewing; the belly rounds out as it fills up.
      step(s.cheek, 120, 9, dt)
      const c = 1 + Math.max(0, s.cheek.x) * 0.06
      cheeks.current.forEach((el) => el?.setAttribute('transform', `scale(${c})`))
      step(s.full, 60, 12, dt)
      belly.current?.setAttribute('transform', `translate(0 -66) scale(${1 + s.full.x * 0.14}) translate(0 66)`)

      // Arms: a wave when it arrives, up when happy, reaching for a cookie, else a lazy swing.
      if (s.wave > 0) s.wave = Math.max(0, s.wave - dt)
      if (s.happy > 0) s.happy = Math.max(0, s.happy - dt)
      const swing = Math.sin(t * 2.2) * 5
      let l = swing
      let r = -swing
      if (s.happy > 0) {
        l = 120 + Math.sin(t * 16) * 15
        r = -120 - Math.sin(t * 16) * 15
      } else if (s.appetite > 0.15) {
        l = 70 * s.appetite
        r = -70 * s.appetite
      } else if (s.wave > 0 && !moving) {
        r = -130 + Math.sin(t * 14) * 25
      }
      if (s.shake > 0) {
        l = 40
        r = -40
      }
      s.armL.t = l
      s.armR.t = r
      step(s.armL, 140, 12, dt)
      step(s.armR, 140, 12, dt)
      arms.current[0]?.setAttribute('transform', `rotate(${s.armL.x} -88 -116)`)
      arms.current[1]?.setAttribute('transform', `rotate(${s.armR.x} 88 -116)`)

      // Crumbs fall, hearts float up.
      s.parts = s.parts.filter((p) => {
        p.life += dt
        p.vy += p.grav * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        const k = 1 - p.life / p.max
        p.el.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${p.life * p.spin * 57}) scale(${0.6 + k * 0.6})`)
        p.el.setAttribute('opacity', String(Math.max(0, Math.min(1, k * 1.5))))
        if (p.life < p.max) return true
        p.el.remove()
        return false
      })

      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      for (const p of s.parts) p.el.remove()
      s.parts = []
    }
    // The loop runs once per monster; everything it reads lives in refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <g ref={root}>
      <ellipse ref={shadow} cx="0" cy="6" rx="112" ry="20" fill="#241a3c" opacity="0.35" />
      <g ref={body}>
        <g onPointerDown={onPoke} style={{ cursor: 'pointer' }}>
          <g ref={horns}>
            <path d="M-62 -196 Q-84 -246 -52 -262 Q-42 -232 -34 -212Z M62 -196 Q84 -246 52 -262 Q42 -232 34 -212Z" fill={skin.horn} />
          </g>
          <ellipse cx="-44" cy="4" rx="32" ry="13" fill={skin.dark} />
          <ellipse cx="44" cy="4" rx="32" ry="13" fill={skin.dark} />
          {[-62, -48, -34, 34, 48, 62].map((x) => (
            <circle key={x} cx={x} cy="9" r="4.5" fill="#fff6dc" />
          ))}
          {/* The back arm sits behind the body. */}
          <g ref={(el) => void (arms.current[1] = el)}>
            <path d="M88 -116 Q124 -94 108 -54" {...line(30, skin.dark)} />
          </g>
          <path d={BODY} fill={skin.body} />
          <path d="M-70 -150 C-64 -196 -30 -216 2 -216 C-30 -196 -52 -160 -56 -110 C-66 -116 -72 -132 -70 -150Z" fill={skin.light} opacity="0.55" />
          <path d={BODY_SHADE} fill={skin.dark} opacity="0.5" />
          {SPECKS.map(([x, y, r]) => (
            <circle key={`${x}`} cx={x} cy={y} r={r} fill={skin.light} opacity="0.7" />
          ))}
          <g ref={belly}>
            <ellipse cx="0" cy="-66" rx="58" ry="54" fill={skin.belly} />
            <ellipse cx="-8" cy="-74" rx="44" ry="40" fill={skin.bellyLight} opacity="0.7" />
            {need === undefined ? null : need === 0 ? (
              <path className="fml-pop" d="M0 -48 C-34 -74 -22 -100 0 -84 C22 -100 34 -74 0 -48Z" fill="#f08aa6" />
            ) : (
              <text key={need} className="fml-need fml-pop" x="0" y="-42" textAnchor="middle">
                {need}
              </text>
            )}
          </g>
          <g ref={(el) => void (arms.current[0] = el)}>
            <path d="M-88 -116 Q-124 -94 -108 -54" {...line(30, skin.body)} />
          </g>
          <g ref={face}>
            <g ref={(el) => void (faces.current.open = el)}>
              {EYES.map((x, i) => (
                <g key={x}>
                  <clipPath id={`${uid}-eye-${i}`}>
                    <circle cx={x} cy={EYE_Y} r={EYE_R} />
                  </clipPath>
                  <circle cx={x} cy={EYE_Y} r={EYE_R} fill="#fff" />
                  <g ref={(el) => void (pupils.current[i] = el)}>
                    <circle cx={x + 2} cy={EYE_Y + 2} r={EYE_R * 0.66} fill={INK} />
                    <circle cx={x - 5} cy={EYE_Y - 7} r={EYE_R * 0.28} fill="#fff" />
                    <circle cx={x + 9} cy={EYE_Y + 9} r={EYE_R * 0.12} fill="#fff" />
                  </g>
                  <g clipPath={`url(#${uid}-eye-${i})`}>
                    <g transform={`translate(0 ${EYE_Y - EYE_R})`}>
                      <rect ref={(el) => void (lids.current[i] = el)} x={x - EYE_R - 2} y="0" width={EYE_R * 2 + 4} height={EYE_R * 2 + 2} fill={skin.body} />
                    </g>
                  </g>
                </g>
              ))}
              <path d="M-56 -198 q14 -10 30 -4 M26 -202 q16 -6 30 4" {...line(5, skin.dark)} />
            </g>
            <g ref={(el) => void (faces.current.happy = el)} visibility="hidden">
              <path d="M-52 -160 q20 -20 40 0 M12 -160 q20 -20 40 0" {...line(7)} />
            </g>
            <g ref={(el) => void (faces.current.giggle = el)} visibility="hidden">
              <path d="M-54 -172 l22 10 l-22 10 M54 -172 l-22 10 l22 10" {...line(6)} />
            </g>
            <g ref={(el) => void (faces.current.yuck = el)} visibility="hidden">
              <path d="M-54 -176 l22 12 l-22 12 M54 -176 l-22 12 l22 12" {...line(6)} />
              <path d="M-12 -104 q12 34 24 0Z" fill="#f08aa6" stroke={INK} strokeWidth="3" />
            </g>
            <clipPath id={`${uid}-mouth`}>
              <path ref={mouthClip} d={mouthPath(0)} />
            </clipPath>
            <path ref={mouth} d={mouthPath(0)} fill={INK} />
            <g clipPath={`url(#${uid}-mouth)`}>
              <ellipse ref={tongue} cx="0" cy="-104" rx="17" ry="10" fill="#f08aa6" />
            </g>
            <path ref={fang} d="M-13.5 -118.5 l7.5 11 l7.5 -11Z" fill="#fff" />
            <ellipse ref={(el) => void (cheeks.current[0] = el)} cx="-64" cy="-132" rx="13" ry="12" fill="#f08aa6" opacity="0.7" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            <ellipse ref={(el) => void (cheeks.current[1] = el)} cx="64" cy="-132" rx="13" ry="12" fill="#f08aa6" opacity="0.7" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          </g>
        </g>
      </g>
      <g ref={fx} pointerEvents="none" />
    </g>
  )
})

/** How far (in the monster's units) to walk off screen: the room's width is plenty. */
function enterFromWidth(g: SVGGElement | null) {
  const svg = g?.ownerSVGElement
  const ctm = screenCtm(g)
  if (!svg || !ctm) return 900
  return svg.getBoundingClientRect().width / ctm.a + 200
}

/** The group's screen matrix, where the browser has one (test DOMs do not). */
function screenCtm(g: SVGGElement | null) {
  if (!g || typeof g.getScreenCTM !== 'function' || typeof DOMPoint === 'undefined') return null
  return g.getScreenCTM()
}

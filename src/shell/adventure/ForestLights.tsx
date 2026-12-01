import type { ReactNode } from 'react'
import { MISSIONS, type Mission, type Reward } from './chapter'

/** The heart of each landmark in painting pixels: where its light glows and where the waiting mission shimmers. */
const HEART: Record<Reward, { x: number; y: number; r: number }> = {
  mail: { x: 285, y: 480, r: 150 },
  shop: { x: 1215, y: 425, r: 165 },
  bunting: { x: 1210, y: 680, r: 130 },
  bridge: { x: 672, y: 500, r: 160 },
  cottage: { x: 840, y: 325, r: 135 },
  lanterns: { x: 1150, y: 90, r: 110 },
}

/** A string of small lights hanging between two points, sagging in the middle. */
function along(x0: number, y0: number, x1: number, y1: number, sag: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1)
    return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + sag * 4 * t * (1 - t) }
  })
}

function Bulbs({ points, r = 6 }: { points: { x: number; y: number }[]; r?: number }) {
  return (
    <>
      {points.map((p, i) => (
        <g key={i} className="adv-bulb" style={{ animationDelay: `${-(i * 0.7) % 3}s` }}>
          <circle cx={p.x} cy={p.y} r={r * 3.2} fill="url(#adv-warm)" />
          <circle cx={p.x} cy={p.y} r={r} fill="#fff1bf" />
        </g>
      ))}
    </>
  )
}

const GLOW = (x: number, y: number, r: number, k = 'adv-warm') => <circle cx={x} cy={y} r={r} fill={`url(#${k})`} />

/** The pennants of the painted bunting: soft gouache colours, not candy brights. */
const FLAGS = ['#e2607e', '#f2b84b', '#3f8f8a', '#f6e7c1', '#9c7bc0', '#e88a4a']

function Bunting() {
  const pts = along(1010, 590, 1440, 572, 30, 12)
  return (
    <g className="adv-bunting">
      <path d={`M${pts.map((p) => `${p.x} ${p.y}`).join(' L')}`} fill="none" stroke="#6b4a2f" strokeWidth="2.2" />
      {pts.slice(0, -1).map((p, i) => {
        const q = pts[i + 1]
        const mx = (p.x + q.x) / 2
        const my = (p.y + q.y) / 2
        return <path key={i} d={`M${p.x + 3} ${p.y + 1} L${q.x - 3} ${q.y + 1} L${mx} ${my + 30} Z`} fill={FLAGS[i % FLAGS.length]} stroke="rgba(60,35,25,0.35)" strokeWidth="1.2" />
      })}
    </g>
  )
}

/** Paper lanterns rising slowly over the forest: the end of the festival preparations. */
const SKY_LANTERNS = [
  { x: 640, y: 210, s: 1 }, { x: 735, y: 120, s: 0.75 }, { x: 870, y: 175, s: 0.9 }, { x: 975, y: 80, s: 0.7 },
  { x: 1045, y: 235, s: 1.1 }, { x: 1235, y: 160, s: 0.85 }, { x: 1325, y: 60, s: 0.65 }, { x: 1395, y: 215, s: 0.95 },
  { x: 545, y: 95, s: 0.6 }, { x: 1105, y: 30, s: 0.55 },
]

function SkyLanterns() {
  return (
    <g className="adv-sky-lanterns">
      {SKY_LANTERNS.map((l, i) => (
        <g key={i} transform={`translate(${l.x} ${l.y}) scale(${l.s})`}>
          <g className="adv-sky-lantern" style={{ animationDelay: `${-i * 1.9}s`, animationDuration: `${14 + (i % 4) * 3}s` }}>
            <circle r="46" fill="url(#adv-warm)" />
            <path d="M-12 -16 Q0 -22 12 -16 L14 14 Q0 20 -14 14 Z" fill="#f6a24a" stroke="#b5602a" strokeWidth="1.5" />
            <path d="M-6 -17 Q-7 0 -6 16 M6 -17 Q7 0 6 16" stroke="rgba(150,70,30,0.45)" strokeWidth="1.2" fill="none" />
            <ellipse cx="0" cy="4" rx="6" ry="8" fill="#fff0b8" opacity="0.9" />
          </g>
        </g>
      ))}
    </g>
  )
}

const LIGHTS: Record<Reward, ReactNode> = {
  // A warm light in the post office lantern and window.
  mail: (
    <>
      {GLOW(285, 470, 130, 'adv-soft')}
      {GLOW(381, 446, 70)}
      <circle cx="381" cy="446" r="11" fill="#fff4c8" />
    </>
  ),
  // The acorn shop's windows shine brighter, with fairy lights along its cap.
  shop: (
    <>
      {GLOW(1140, 425, 55)}
      {GLOW(1197, 420, 55)}
      {GLOW(1290, 422, 60)}
      <Bulbs points={along(1092, 392, 1360, 392, 22, 11)} />
    </>
  ),
  // Colourful bunting over the meadow by the easel.
  bunting: <Bunting />,
  // Little lamps along the stone bridge, lighting the way across.
  bridge: (
    <>
      {GLOW(672, 505, 150, 'adv-soft')}
      <Bulbs points={[{ x: 548, y: 486 }, { x: 590, y: 471 }, { x: 635, y: 463 }, { x: 680, y: 461 }, { x: 725, y: 466 }, { x: 765, y: 476 }, { x: 800, y: 490 }]} r={7} />
      <Bulbs points={along(812, 512, 900, 445, -8, 4)} r={5} />
    </>
  ),
  // The cottage glows cosy and festive.
  cottage: (
    <>
      {GLOW(840, 330, 120, 'adv-soft')}
      {GLOW(781, 331, 42)}
      {GLOW(901, 334, 42)}
      {GLOW(832, 345, 36)}
      <Bulbs points={along(742, 300, 942, 302, 16, 9)} r={5} />
    </>
  ),
  // The tower lights up and the lanterns rise.
  lanterns: (
    <>
      {GLOW(1150, 90, 110)}
      <SkyLanterns />
    </>
  ),
}

/**
 * The festive lights painted over the forest by code: one more for every finished mission, so the forest grows warmer
 * and brighter as the chapter goes on. The waiting mission's landmark shimmers softly. Never catches a tap.
 */
export function ForestLights({ done, lit, next }: { done: number; lit: string | null; next?: Mission }) {
  const heart = next ? HEART[next.reward] : undefined
  return (
    <svg className="adv-lights" viewBox="0 0 1448 1086" preserveAspectRatio="none" aria-hidden focusable="false">
      <defs>
        <radialGradient id="adv-warm">
          <stop offset="0" stopColor="#fff3c0" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffc96b" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="adv-soft">
          <stop offset="0" stopColor="#ffe3a0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffb860" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Evening falls a little as the festival nears, so the new lights shine. */}
      <rect className="adv-dusk" width="1448" height="1086" style={{ opacity: Math.min(done, 5) * 0.035 }} />
      {heart && <circle className="adv-heart" cx={heart.x} cy={heart.y} r={heart.r} fill="url(#adv-soft)" />}
      {MISSIONS.slice(0, done).map((m) => (
        <g key={m.game} className={`adv-light${lit === m.game ? ' adv-light-new' : ''}`}>
          {LIGHTS[m.reward]}
        </g>
      ))}
    </svg>
  )
}

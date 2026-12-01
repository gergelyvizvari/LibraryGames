import { ACTIVITIES, type Chapter, type LocationId } from './chapter'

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

/** Gouache-coloured pennants for bunting. */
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

/** Paper lanterns rising slowly: the finale. */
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

// --- Ambient living-world layers ---

/** Fireflies: tiny warm dots that drift gently across the forest. */
const FIREFLIES = [
  { x: 320, y: 380, d: 12 }, { x: 540, y: 290, d: 15 }, { x: 780, y: 420, d: 10 },
  { x: 1020, y: 350, d: 18 }, { x: 1200, y: 500, d: 13 }, { x: 460, y: 520, d: 16 },
  { x: 900, y: 180, d: 11 }, { x: 650, y: 600, d: 14 }, { x: 1100, y: 270, d: 17 },
  { x: 350, y: 650, d: 19 }, { x: 1300, y: 400, d: 12 }, { x: 200, y: 450, d: 15 },
]

function Fireflies() {
  return (
    <g className="adv-fireflies">
      {FIREFLIES.map((f, i) => (
        <circle
          key={i}
          className="adv-firefly"
          cx={f.x}
          cy={f.y}
          r="3.5"
          fill="#fff4c0"
          style={{ animationDuration: `${f.d}s`, animationDelay: `${-(i * 2.3) % f.d}s` }}
        />
      ))}
    </g>
  )
}

/** Drifting leaves: a few autumn leaves floating gently. */
const LEAVES = [
  { x: 180, y: 120, d: 22 }, { x: 520, y: 80, d: 26 }, { x: 880, y: 100, d: 20 },
  { x: 1150, y: 150, d: 24 }, { x: 350, y: 200, d: 28 }, { x: 700, y: 60, d: 21 },
]

function DriftingLeaves() {
  return (
    <g className="adv-leaves-layer">
      {LEAVES.map((l, i) => (
        <g key={i} className="adv-leaf-drift" style={{ animationDuration: `${l.d}s`, animationDelay: `${-(i * 3.7) % l.d}s` }}>
          <path
            d={`M${l.x} ${l.y} c3-2 6 0 8 3 c-1 3-5 4-8 1z`}
            fill={['#c47a3a', '#d4944e', '#a86832', '#c89050', '#b8703c', '#d9a060'][i]}
            opacity="0.7"
          />
        </g>
      ))}
    </g>
  )
}

/** Soft clouds drifting slowly across the sky. */
function Clouds() {
  return (
    <g className="adv-clouds-layer">
      <ellipse className="adv-cloud" cx="200" cy="60" rx="90" ry="22" style={{ animationDuration: '80s', animationDelay: '0s' }} />
      <ellipse className="adv-cloud" cx="600" cy="40" rx="70" ry="18" style={{ animationDuration: '95s', animationDelay: '-30s' }} />
      <ellipse className="adv-cloud" cx="1050" cy="55" rx="85" ry="20" style={{ animationDuration: '70s', animationDelay: '-15s' }} />
      <ellipse className="adv-cloud" cx="1350" cy="35" rx="65" ry="16" style={{ animationDuration: '90s', animationDelay: '-50s' }} />
    </g>
  )
}

/** Water shimmer on the stream. */
function WaterShimmer() {
  return (
    <g className="adv-water-layer">
      <line className="adv-water" x1="480" y1="490" x2="560" y2="486" style={{ animationDelay: '0s' }} />
      <line className="adv-water" x1="510" y1="500" x2="580" y2="496" style={{ animationDelay: '-1.5s' }} />
      <line className="adv-water" x1="540" y1="510" x2="620" y2="505" style={{ animationDelay: '-3s' }} />
      <line className="adv-water" x1="560" y1="520" x2="650" y2="514" style={{ animationDelay: '-0.8s' }} />
      <line className="adv-water" x1="590" y1="530" x2="680" y2="524" style={{ animationDelay: '-2.2s' }} />
    </g>
  )
}

// --- Earned decorations ---

/**
 * Every activity's visible decoration in the forest, keyed by game ID.
 * They are positioned using the painting's 1448×1086 coordinate space.
 */
const DECORATIONS: Record<string, React.ReactNode> = {
  // --- Village (post office, left ~285, 480) ---
  'hedgehog-post': (
    <>
      {GLOW(285, 470, 130, 'adv-soft')}
      {GLOW(381, 446, 70)}
      <circle cx="381" cy="446" r="11" fill="#fff4c8" />
    </>
  ),
  'story-order': (
    <>
      {GLOW(230, 500, 80, 'adv-soft')}
      <Bulbs points={along(190, 495, 320, 490, 12, 5)} r={4} />
    </>
  ),
  'opposites': (
    <>
      {GLOW(340, 420, 60, 'adv-soft')}
      <rect x="336" y="400" width="18" height="26" rx="3" fill="#f6e7c1" stroke="#6b4a2f" strokeWidth="1.5" />
      <rect x="310" y="408" width="18" height="26" rx="3" fill="#f6e7c1" stroke="#6b4a2f" strokeWidth="1.5" />
    </>
  ),
  'word-families': (
    <>
      <Bulbs points={along(200, 440, 370, 435, 18, 8)} r={3.5} />
    </>
  ),
  // --- Market (acorn shop, right ~1215, 425) ---
  'acorn-shop': (
    <>
      {GLOW(1140, 425, 55)}
      {GLOW(1197, 420, 55)}
      {GLOW(1290, 422, 60)}
      <Bulbs points={along(1092, 392, 1360, 392, 22, 11)} />
    </>
  ),
  'color-sort': (
    <>
      {GLOW(1150, 460, 50, 'adv-soft')}
      {['#e2607e', '#f2b84b', '#3f8f8a'].map((c, i) => (
        <circle key={i} cx={1140 + i * 36} cy={462} r={10} fill={c} opacity={0.8} />
      ))}
    </>
  ),
  'how-many': (
    <>
      {GLOW(1260, 460, 55, 'adv-soft')}
      <rect x="1240" y="445" width="40" height="30" rx="5" fill="#f6e7c1" stroke="#6b4a2f" strokeWidth="1.5" />
      <circle cx="1260" cy="455" r="4" fill="#d9534f" />
    </>
  ),
  'even-odd': (
    <>
      <Bulbs points={[{ x: 1120, y: 480 }, { x: 1170, y: 478 }, { x: 1220, y: 476 }, { x: 1280, y: 475 }]} r={4} />
    </>
  ),
  // --- Meadow (easel area, right-lower ~1210, 680) ---
  'rainbow-mix': <Bunting />,
  'busy-bees': (
    <>
      {GLOW(1100, 700, 90, 'adv-soft')}
      {[1060, 1100, 1140, 1180].map((x, i) => (
        <circle key={i} cx={x} cy={710 + (i % 2) * 8} r={8} fill={['#ff9f43', '#feca57', '#ff6b6b', '#1dd1a1'][i]} opacity={0.7} />
      ))}
    </>
  ),
  'balloon-pop': (
    <>
      {[1250, 1280, 1310].map((x, i) => (
        <g key={i}>
          <line x1={x} y1={650} x2={x} y2={680} stroke="#8d6e63" strokeWidth="1.2" />
          <ellipse cx={x} cy={642} rx={10} ry={13} fill={['#ff6b6b', '#54a0ff', '#feca57'][i]} opacity={0.8} />
          {GLOW(x, 642, 25, 'adv-soft')}
        </g>
      ))}
    </>
  ),
  'rhythm-copy': (
    <>
      {GLOW(1350, 650, 50, 'adv-soft')}
      <Bulbs points={along(1300, 640, 1420, 635, 15, 5)} r={4} />
    </>
  ),
  // --- River crossing (bridge, center ~672, 500) ---
  'bridge-builder': (
    <>
      {GLOW(672, 505, 150, 'adv-soft')}
      <Bulbs points={[{ x: 548, y: 486 }, { x: 590, y: 471 }, { x: 635, y: 463 }, { x: 680, y: 461 }, { x: 725, y: 466 }, { x: 765, y: 476 }, { x: 800, y: 490 }]} r={7} />
      <Bulbs points={along(812, 512, 900, 445, -8, 4)} r={5} />
    </>
  ),
  'lily-pads': (
    <>
      {[520, 560, 605, 650].map((x, i) => (
        <g key={i}>
          {GLOW(x, 530 + i * 6, 30, 'adv-soft')}
          <circle cx={x} cy={530 + i * 6} r={5} fill="#c8e9b0" opacity={0.8} />
        </g>
      ))}
    </>
  ),
  'shadow-match': (
    <>
      {[730, 770, 810].map((x, i) => (
        <g key={i}>
          {GLOW(x, 505 - i * 5, 35)}
          <ellipse cx={x} cy={505 - i * 5} rx={8} ry={12} fill="#fff4c8" opacity={0.6} />
        </g>
      ))}
    </>
  ),
  'maze-dash': (
    <>
      <Bulbs points={along(500, 520, 450, 480, 5, 4)} r={4} />
      <Bulbs points={along(850, 490, 920, 440, -5, 3)} r={4} />
    </>
  ),
  // --- Lantern hill (cottage + tower, upper ~840, 325) ---
  'forest-feast': (
    <>
      {GLOW(840, 330, 120, 'adv-soft')}
      {GLOW(781, 331, 42)}
      {GLOW(901, 334, 42)}
      {GLOW(832, 345, 36)}
      <Bulbs points={along(742, 300, 942, 302, 16, 9)} r={5} />
    </>
  ),
  'animal-sounds': (
    <>
      <Bulbs points={along(760, 285, 920, 282, 14, 7)} r={3.5} />
      {FLAGS.slice(0, 4).map((c, i) => {
        const pts = along(760, 285, 920, 282, 14, 7)
        const p = pts[i + 1]
        const q = pts[i + 2]
        if (!p || !q) return null
        const mx = (p.x + q.x) / 2
        return <path key={i} d={`M${p.x + 2} ${p.y + 1} L${q.x - 2} ${q.y + 1} L${mx} ${(p.y + q.y) / 2 + 18} Z`} fill={c} stroke="rgba(60,35,25,0.3)" strokeWidth="1" />
      })}
    </>
  ),
  'clock-catch': (
    <>
      {GLOW(1150, 130, 60)}
      <circle cx="1150" cy="130" r="14" fill="#fff4c8" stroke="#6b4a2f" strokeWidth="1.5" />
      <line x1="1150" y1="130" x2="1150" y2="120" stroke="#6b4a2f" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="1150" y1="130" x2="1157" y2="133" stroke="#6b4a2f" strokeWidth="1.2" strokeLinecap="round" />
    </>
  ),
  'firefly-night': (
    <>
      {GLOW(1150, 90, 110)}
      <SkyLanterns />
    </>
  ),
}

/** The heart of each location: where the waiting mission shimmers. */
const LOCATION_HEARTS: Record<LocationId, { x: number; y: number; r: number }> = {
  village: { x: 285, y: 480, r: 150 },
  market: { x: 1215, y: 425, r: 165 },
  meadow: { x: 1210, y: 680, r: 130 },
  river: { x: 672, y: 500, r: 160 },
  hill: { x: 840, y: 325, r: 135 },
}

/**
 * The festive lights painted over the forest: one decoration per finished activity, so the forest grows warmer and
 * brighter as the adventure goes on. The suggested location shimmers softly. Ambient layers make the forest alive
 * even before any activity is complete. Never catches a tap.
 */
export function ForestLights({ chapter, lit, suggestedLoc }: { chapter: Chapter; lit: string | null; suggestedLoc?: LocationId }) {
  const done = new Set(chapter.completed)
  const heart = suggestedLoc ? LOCATION_HEARTS[suggestedLoc] : undefined
  const duskLevel = Math.min(chapter.completed.length, 18) * 0.01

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

      {/* Ambient living-world layers: always present */}
      <Clouds />
      <WaterShimmer />
      <DriftingLeaves />
      <Fireflies />

      {/* Evening falls as the festival nears. */}
      <rect className="adv-dusk" width="1448" height="1086" style={{ opacity: duskLevel }} />
      {heart && <circle className="adv-heart" cx={heart.x} cy={heart.y} r={heart.r} fill="url(#adv-soft)" />}
      {ACTIVITIES.map((a) =>
        done.has(a.game) && DECORATIONS[a.game] ? (
          <g key={a.game} className={`adv-light${lit === a.game ? ' adv-light-new' : ''}`}>
            {DECORATIONS[a.game]}
          </g>
        ) : null,
      )}
    </svg>
  )
}

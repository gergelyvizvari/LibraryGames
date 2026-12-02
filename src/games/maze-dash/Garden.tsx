import './maze-art.css'
import cheese from './art/cheese.webp'
import materials from './art/materials-v1.webp'
import mouse from './art/mouse.webp'
import { E, S, type Maze } from './logic'

// The maze is a timber-framed hedge garden seen from above, laid on the painted lawn.
// Materials atlas (3 square cells, horizontal): ground tile | hedge segment | wooden frame.

const U = 100

// In a normalized 300×100 coordinate space, each material cell is 100×100.
const GROUND_VB = '0 0 100 100'
const HEDGE_VB = '100 0 100 100'

/** Sandy ground tile clipped from the materials atlas. */
function GroundCell({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox={GROUND_VB}>
      <image href={materials} x="0" y="0" width="300" height="100" preserveAspectRatio="none" />
    </svg>
  )
}

/** One hedge wall segment centered at (cx, cy), optionally rotated 90° for vertical walls. */
function HedgeSeg({ cx, cy, vertical }: { cx: number; cy: number; vertical: boolean }) {
  const rot = vertical ? `rotate(90 ${cx} ${cy})` : undefined
  return (
    <svg x={cx - U / 2} y={cy - U / 2} width={U} height={U} viewBox={HEDGE_VB} transform={rot}>
      <image href={materials} x="0" y="0" width="300" height="100" preserveAspectRatio="none" />
    </svg>
  )
}

/** Wooden frame border using four cropped atlas strips (constant 30-unit thickness, entirely outside playable floor). */
function Frame({ W, H }: { W: number; H: number }) {
  const pad = 30
  return (
    <g>
      {/* Top strip: cropped to top 10% of frame cell */}
      <svg x={-pad} y={-pad} width={W + pad * 2} height={pad} viewBox="200 0 100 10" preserveAspectRatio="none" style={{ overflow: 'hidden' }}>
        <image href={materials} x="0" y="0" width="300" height="100" preserveAspectRatio="none" />
      </svg>
      {/* Bottom strip: cropped to bottom 10% of frame cell */}
      <svg x={-pad} y={H} width={W + pad * 2} height={pad} viewBox="200 90 100 10" preserveAspectRatio="none" style={{ overflow: 'hidden' }}>
        <image href={materials} x="0" y="0" width="300" height="100" preserveAspectRatio="none" />
      </svg>
      {/* Left strip: cropped to left edge */}
      <svg x={-pad} y={0} width={pad} height={H} viewBox="200 10 10 80" preserveAspectRatio="none" style={{ overflow: 'hidden' }}>
        <image href={materials} x="0" y="0" width="300" height="100" preserveAspectRatio="none" />
      </svg>
      {/* Right strip: cropped to right edge */}
      <svg x={W} y={0} width={pad} height={H} viewBox="290 10 10 80" preserveAspectRatio="none" style={{ overflow: 'hidden' }}>
        <image href={materials} x="0" y="0" width="300" height="100" preserveAspectRatio="none" />
      </svg>
    </g>
  )
}

/** The painted mouse (from above), rotates with facing direction. */
function Mouse() {
  return (
    <image href={mouse} x="-32" y="-40" width="64" height="80" preserveAspectRatio="xMidYMid meet" />
  )
}

/** Mouse shadow, stays on ground and does not rotate. */
function MouseShadow() {
  return (
    <ellipse cx="2" cy="30" rx="22" ry="6" fill="#241a3c" opacity="0.25" />
  )
}

function Cheese() {
  return (
    <>
      <ellipse cx="0" cy="24" rx="28" ry="6" fill="#241a3c" opacity="0.22" />
      <image href={cheese} x="-34" y="-30" width="68" height="62" preserveAspectRatio="xMidYMax meet" />
    </>
  )
}

export function Garden({
  maze, pos, trail, won, facing, moveCount,
}: {
  maze: Maze; pos: number; trail: number[]; won: boolean; facing: number; moveCount: number
}) {
  const { w, h, open } = maze
  const W = w * U
  const H = h * U
  const xy = (i: number): [number, number] => [(i % w) * U + U / 2, Math.floor(i / w) * U + U / 2]
  const [mx, my] = xy(pos)
  const [gx, gy] = xy(w * h - 1)
  const k = Math.min(1.15, 0.72 + 6 / (w + h))

  // Collect internal wall centers for hedge placement.
  const hWalls: { cx: number; cy: number; vertical: boolean }[] = []
  open.forEach((o, i) => {
    const col = i % w
    const row = Math.floor(i / w)
    const x = col * U
    const y = row * U
    // Right wall (vertical hedge): between this cell and the next to the right.
    if (!(o & E) && col < w - 1) hWalls.push({ cx: x + U, cy: y + U / 2, vertical: true })
    // Bottom wall (horizontal hedge): between this cell and the one below.
    if (!(o & S) && row < h - 1) hWalls.push({ cx: x + U / 2, cy: y + U, vertical: false })
  })

  return (
    <svg className="md-art" viewBox={`0 0 ${W} ${H}`} aria-hidden focusable="false">
      {/* Drop shadow under frame */}
      <rect x="-30" y="-20" width={W + 60} height={H + 60} rx="40" fill="#241a3c" opacity="0.28" />

      {/* Sandy ground tiles: cover floor + a strip under the frame edges */}
      {Array.from({ length: w * h }, (_, i) => {
        const col = i % w
        const row = Math.floor(i / w)
        return <GroundCell key={i} x={col * U} y={row * U} size={U} />
      })}

      {/* Breadcrumb trail */}
      {trail.map((i) => {
        const [x, y] = xy(i)
        return i === pos ? null : <circle key={i} className="md-crumb" cx={x} cy={y} r="9" fill="#fff6dc" />
      })}

      {/* Internal hedge walls */}
      {hWalls.map(({ cx, cy, vertical }, i) => (
        <HedgeSeg key={i} cx={cx} cy={cy} vertical={vertical} />
      ))}

      {/* Wooden frame on top of hedges, transparent inside */}
      <Frame W={W} H={H} />

      {/* Cheese at goal */}
      <g transform={`translate(${gx} ${gy}) scale(${k})`}>
        <g className={won ? 'md-gone' : 'md-cheese'}>
          <Cheese />
        </g>
      </g>

      {/* Mouse: position transitions via .md-mouse, direction via .md-mouse-dir */}
      <g className="md-mouse" style={{ transform: `translate(${mx}px, ${my}px)` }}>
        {/* Shadow stays on ground and does not rotate */}
        <g transform={`scale(${k})`}>
          <MouseShadow />
        </g>
        {/* Body rotates with facing direction */}
        <g className="md-mouse-dir" style={{ transform: `rotate(${facing}deg)` }}>
          <g transform={`scale(${k})`}>
            <g key={moveCount} className={won ? 'md-cheer' : 'md-moved'}>
              <Mouse />
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
}

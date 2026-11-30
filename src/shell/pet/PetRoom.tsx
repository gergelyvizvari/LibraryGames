import type { ReactNode } from 'react'
import type { RoomLayout } from './layout'

/**
 * The monster's own room, drawn like the monster: warm striped wallpaper, a mint wainscot, a honey wooden floor, an
 * arched window with curtains and a patch of sunlight. Furniture and the monster go in as `children`.
 */
export function PetRoom({ layout, children }: { layout: RoomLayout; children: ReactNode }) {
  const { w, h, u, floorY, wainscot, win } = layout
  const top = floorY - wainscot
  const panels = Math.max(3, Math.round(w / (110 * u)))
  const panelW = w / panels
  // Floor boards get closer together towards the back.
  const boards = Array.from({ length: 7 }, (_, i) => floorY + (h - floorY) * ((i + 1) / 8) ** 1.6)
  return (
    <svg className="pet-svg" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <defs>
        <pattern id="pet-paper" width={60 * u} height={60 * u} patternUnits="userSpaceOnUse">
          <rect width={30 * u} height={60 * u} fill="#ffdfa6" />
          <g transform={`translate(${45 * u} ${18 * u}) scale(${u})`} fill="#f7b98a" opacity="0.8">
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3.4} cy={Math.sin((a * Math.PI) / 180) * 3.4} r="2.6" />
            ))}
            <circle r="2" fill="#fff6dc" />
          </g>
          <circle cx={45 * u} cy={48 * u} r={1.8 * u} fill="#f7b98a" opacity="0.6" />
        </pattern>
        <linearGradient id="pet-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe2ad" />
          <stop offset="1" stopColor="#fff0cf" />
        </linearGradient>
        <linearGradient id="pet-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c98a50" />
          <stop offset="1" stopColor="#e7ae6f" />
        </linearGradient>
        <linearGradient id="pet-sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff8d8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff8d8" stopOpacity="0.12" />
        </linearGradient>
      </defs>

      {/* Wall and wainscot. */}
      <rect width={w} height={top} fill="url(#pet-wall)" />
      <rect width={w} height={top} fill="url(#pet-paper)" />
      <rect y={top} width={w} height={wainscot} fill="#8fd0c0" />
      {Array.from({ length: panels }, (_, i) => (
        <rect key={i} x={i * panelW + 10 * u} y={top + 20 * u} width={panelW - 20 * u} height={Math.max(6, wainscot - 34 * u)} rx={6 * u} fill="#7dc2b1" />
      ))}
      {Array.from({ length: panels }, (_, i) => (
        <rect key={i} x={i * panelW + 10 * u} y={top + 20 * u} width={panelW - 20 * u} height={4 * u} rx={2 * u} fill="#6aae9e" opacity="0.7" />
      ))}
      <rect y={top - 3 * u} width={w} height={11 * u} rx={3 * u} fill="#b9e8dc" />
      <rect y={top + 8 * u} width={w} height={3 * u} fill="#6aae9e" opacity="0.6" />

      {/* A mouse hole, because every good room has one. */}
      <g transform={`translate(${w - 46 * u} ${floorY}) scale(${u})`}>
        <path d="M-15 0 V-14 A15 15 0 0 1 15 -14 V0Z" fill="#33284a" />
        <path d="M-15 0 V-14 A15 15 0 0 1 15 -14 V0" fill="none" stroke="#6aae9e" strokeWidth="4" />
      </g>

      {/* Floor: honey boards with staggered seams, a cream skirting along the wall. */}
      <rect y={floorY} width={w} height={h - floorY} fill="url(#pet-floor)" />
      {boards.map((y, i) => (
        <g key={i}>
          <rect y={y} width={w} height={Math.max(1.5, 2 * u * ((i + 2) / 6))} fill="#b5763f" opacity="0.55" />
          {Array.from({ length: Math.ceil(w / (150 * u)) + 1 }, (_, j) => {
            const x = (j + (i % 2) * 0.5) * 150 * u
            const prev = i ? boards[i - 1] : floorY
            return <rect key={j} x={x} y={prev} width={2 * u} height={y - prev} fill="#b5763f" opacity="0.35" />
          })}
        </g>
      ))}
      <rect y={floorY - 6 * u} width={w} height={10 * u} fill="#fff0cf" />
      <rect y={floorY + 4 * u} width={w} height={4 * u} fill="#a8673a" opacity="0.45" />

      <Window {...win} u={u} floorY={floorY} />
      {children}
    </svg>
  )
}

function Window({ x, y, w, h, u, floorY }: { x: number; y: number; w: number; h: number; u: number; floorY: number }) {
  const shape = `M${x} ${y + h} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h}Z`
  const sill = y + h
  return (
    <g>
      {/* Sunlight through the window, falling across the floor. */}
      <path d={`M${x + w * 0.1} ${sill} L${x + w * 0.9} ${sill} L${x + w * 2.3} ${floorY + (floorY - sill) * 0.9} L${x + w * 0.5} ${floorY + (floorY - sill) * 0.9}Z`} fill="url(#pet-sun)" />
      <path d={shape} fill="#fff6dc" stroke="#fff6dc" strokeWidth={w * 0.14} strokeLinejoin="round" />
      <clipPath id="pet-win">
        <path d={shape} />
      </clipPath>
      <g clipPath="url(#pet-win)">
        <rect x={x} y={y} width={w} height={h} fill="#9fdcee" />
        <rect x={x} y={y + h * 0.55} width={w} height={h * 0.45} fill="#c4ecf5" />
        <circle cx={x + w * 0.7} cy={y + h * 0.26} r={w * 0.12} fill="#fff3a8" />
        <circle cx={x + w * 0.7} cy={y + h * 0.26} r={w * 0.18} fill="#fff3a8" opacity="0.35" />
        <g className="pet-cloud">
          <circle cx={x + w * 0.22} cy={y + h * 0.36} r={w * 0.11} fill="#fff" />
          <circle cx={x + w * 0.34} cy={y + h * 0.33} r={w * 0.13} fill="#fff" />
          <circle cx={x + w * 0.46} cy={y + h * 0.37} r={w * 0.09} fill="#fff" />
        </g>
        <path d={`M${x - 10} ${y + h * 0.78} Q${x + w * 0.3} ${y + h * 0.58} ${x + w * 0.62} ${y + h * 0.74} Q${x + w * 0.85} ${y + h * 0.64} ${x + w + 10} ${y + h * 0.7} V${y + h + 4} H${x - 10}Z`} fill="#8fcf6a" />
        <path d={`M${x - 10} ${y + h * 0.9} Q${x + w * 0.4} ${y + h * 0.76} ${x + w + 10} ${y + h * 0.88} V${y + h + 4} H${x - 10}Z`} fill="#6aa84a" />
        <g transform={`translate(${x + w * 0.3} ${y + h * 0.72})`}>
          <rect x={-w * 0.02} y={-w * 0.06} width={w * 0.04} height={w * 0.1} fill="#8a5a2c" />
          <circle cy={-w * 0.12} r={w * 0.08} fill="#44802f" />
        </g>
      </g>
      <path d={`M${x + w / 2} ${y} V${y + h} M${x} ${y + h * 0.56} H${x + w}`} stroke="#fff6dc" strokeWidth={w * 0.05} />
      {/* The sill. */}
      <rect x={x - w * 0.16} y={sill + w * 0.04} width={w * 1.32} height={w * 0.1} rx={w * 0.05} fill="#fff6dc" />
      <rect x={x - w * 0.16} y={sill + w * 0.11} width={w * 1.32} height={w * 0.035} fill="#e0c99a" />
      {/* Curtain rod and pink curtains, tied back. */}
      <rect x={x - w * 0.34} y={y - w * 0.13} width={w * 1.68} height={6 * u} rx={3 * u} fill="#a66a2c" />
      <circle cx={x - w * 0.34} cy={y - w * 0.13 + 3 * u} r={6 * u} fill="#c98f47" />
      <circle cx={x + w * 1.34} cy={y - w * 0.13 + 3 * u} r={6 * u} fill="#c98f47" />
      {[-1, 1].map((s) => {
        const edge = s < 0 ? x - w * 0.3 : x + w * 1.3
        const inner = s < 0 ? x + w * 0.12 : x + w * 0.88
        const tie = y + h * 0.62
        const top = y - w * 0.1
        const bottom = sill + w * 0.3
        const mid = (edge + inner) / 2
        return (
          <g key={s}>
            <path d={`M${edge} ${top} H${inner} Q${inner} ${tie - h * 0.25} ${mid + s * w * 0.03} ${tie} Q${mid - s * w * 0.06} ${tie + h * 0.12} ${inner - s * w * 0.02} ${bottom} H${edge}Z`} fill="#f08aa6" />
            <path d={`M${edge} ${top} H${edge - s * w * 0.12} Q${edge - s * w * 0.1} ${tie} ${edge - s * w * 0.14} ${bottom} H${edge}Z`} fill="#e2607e" />
            <path d={`M${(edge + mid) / 2} ${top} Q${(edge + mid) / 2 - s * w * 0.02} ${tie} ${(edge + inner) / 2 - s * w * 0.04} ${bottom}`} stroke="#e2607e" strokeWidth={4 * u} fill="none" opacity="0.6" />
            <ellipse cx={mid + s * w * 0.03} cy={tie} rx={w * 0.12} ry={w * 0.05} fill="#f2c14e" />
            {Array.from({ length: 5 }, (_, i) => (
              <circle key={i} cx={edge + (inner - edge) * (i / 4)} cy={top + 4 * u} r={2.6 * u} fill="#fff6dc" opacity="0.8" />
            ))}
          </g>
        )
      })}
    </g>
  )
}

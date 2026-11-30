import type { ReactNode } from 'react'
import type { SceneLayout } from './layout'

export const INK = '#33284a'

/** Every monster of a stage has its own colours. */
export const skins = [
  { body: '#8364e4', light: '#ab90f6', dark: '#5a3fc0', belly: '#d6c8fb', bellyLight: '#e6dcfd', horn: '#f08aa6' },
  { body: '#3fb0a8', light: '#7fd6c8', dark: '#23807c', belly: '#c9f0e6', bellyLight: '#e2f9f2', horn: '#f2c14e' },
  { body: '#e2607e', light: '#f79ab0', dark: '#b63c5c', belly: '#fbd3dc', bellyLight: '#fde6ea', horn: '#f2c14e' },
  { body: '#f0a646', light: '#f8cf7c', dark: '#c97a22', belly: '#fde8c0', bellyLight: '#fef3da', horn: '#e2607e' },
  { body: '#6aa84a', light: '#a4d476', dark: '#44802f', belly: '#dbf0c4', bellyLight: '#ecf8de', horn: '#f08aa6' },
]
export type Skin = (typeof skins)[number]

function Window({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const shape = `M${x} ${y + h} V${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h}Z`
  return (
    <g>
      <path d={shape} fill="#fff6dc" stroke="#fff6dc" strokeWidth={w * 0.12} strokeLinejoin="round" />
      <clipPath id="fml-win">
        <path d={shape} />
      </clipPath>
      {/* The Number Peaks, where the map led in. */}
      <g clipPath="url(#fml-win)">
        <rect x={x} y={y} width={w} height={h} fill="#9fdcee" />
        <circle cx={x + w * 0.72} cy={y + h * 0.25} r={w * 0.1} fill="#fff8c0" />
        <g className="fml-cloud">
          <circle cx={x + w * 0.2} cy={y + h * 0.3} r={w * 0.12} fill="#fff" />
          <circle cx={x + w * 0.32} cy={y + h * 0.32} r={w * 0.09} fill="#fff" />
        </g>
        <path d={`M${x + w * 0.1} ${y + h} L${x + w * 0.38} ${y + h * 0.42} L${x + w * 0.62} ${y + h}Z`} fill="#6f5f9c" />
        <path d={`M${x + w * 0.38} ${y + h * 0.42} L${x + w * 0.62} ${y + h} L${x + w * 0.44} ${y + h}Z`} fill="#54467f" />
        <path d={`M${x + w * 0.38} ${y + h * 0.42} l${-w * 0.07} ${h * 0.14} l${w * 0.05} ${-h * 0.03} l${w * 0.04} ${h * 0.04} l${w * 0.06} ${-h * 0.02}Z`} fill="#fff" />
        <path d={`M${x + w * 0.5} ${y + h} L${x + w * 0.74} ${y + h * 0.55} L${x + w} ${y + h}Z`} fill="#8274ad" />
        <path d={`M${x + w * 0.74} ${y + h * 0.55} l${-w * 0.05} ${h * 0.1} l${w * 0.05} ${-h * 0.02} l${w * 0.05} ${h * 0.03}Z`} fill="#fff" />
        <path d={`M${x - 10} ${y + h} Q${x + w * 0.25} ${y + h * 0.72} ${x + w * 0.5} ${y + h * 0.86} Q${x + w * 0.8} ${y + h * 0.74} ${x + w + 10} ${y + h * 0.9} V${y + h + 5} H${x - 10}Z`} fill="#c5d86b" />
      </g>
      <path d={`M${x + w / 2} ${y} V${y + h} M${x} ${y + h * 0.55} H${x + w}`} stroke="#fff6dc" strokeWidth={w * 0.05} />
      <rect x={x - w * 0.14} y={y + h + w * 0.03} width={w * 1.28} height={w * 0.1} rx={w * 0.05} fill="#fff6dc" />
      <rect x={x - w * 0.14} y={y + h + w * 0.1} width={w * 1.28} height={w * 0.035} fill="#d9c9a6" />
    </g>
  )
}

function Jar({ x, y, k, color, lid }: { x: number; y: number; k: number; color: string; lid: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x="-15" y="-44" width="30" height="44" rx="9" fill={color} />
      <rect x="-15" y="-44" width="11" height="44" rx="5" fill="#fff" opacity="0.25" />
      <rect x="-17" y="-52" width="34" height="11" rx="4" fill={lid} />
      <circle cx="0" cy="-20" r="8" fill="#fff6dc" opacity="0.9" />
    </g>
  )
}

/** The monster's kitchen: wall, floor, a lamp, a window and a shelf, with the monster (`children`) on the rug. */
export function Room({ w, h, layout, children }: { w: number; h: number; layout: SceneLayout; children: ReactNode }) {
  const { k, floorY, wainscot, monster: m, lampX, win, shelf } = layout
  const panels = Math.max(2, Math.round(w / (130 * k)))
  const panelW = (w - 28) / panels
  return (
    <svg className="fml-svg" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden focusable="false">
      <defs>
        <linearGradient id="fml-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a46a6" />
          <stop offset="0.6" stopColor="#4a57b8" />
        </linearGradient>
        <pattern id="fml-dia" width="44" height="64" patternUnits="userSpaceOnUse">
          <path d="M22 0 L44 32 L22 64 L0 32Z" fill="#5b68c8" opacity="0.35" />
        </pattern>
        <linearGradient id="fml-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3a8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff3a8" stopOpacity="0.06" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill="url(#fml-wall)" />
      <rect width={w} height={floorY} fill="url(#fml-dia)" />
      <rect y={floorY - wainscot} width={w} height={wainscot} fill="#36409a" />
      <rect y={floorY - wainscot} width={w} height={7 * k} fill="#5562c6" />
      {Array.from({ length: panels }, (_, i) => (
        <rect key={i} x={14 + i * panelW} y={floorY - wainscot + 20 * k} width={panelW - 14} height={Math.max(8, wainscot - 40 * k)} rx={6} fill="#2e3789" />
      ))}
      <rect y={floorY} width={w} height={h - floorY} fill="#5d3d6c" />
      <rect y={floorY} width={w} height={8 * k} fill="#452a55" />
      {[1, 2, 3, 4, 5].map((i) => (
        <rect key={i} y={floorY + (8 + i * i * 5) * k} width={w} height={2} fill="#452a55" opacity="0.5" />
      ))}
      <Window {...win} />
      <g>
        <rect x={shelf.x} y={shelf.y} width={shelf.w} height={10 * k} rx={4 * k} fill="#b5825a" />
        <rect x={shelf.x} y={shelf.y + 7 * k} width={shelf.w} height={4 * k} fill="#8a5a3c" />
        <Jar x={shelf.x + 28 * k} y={shelf.y} k={k} color="#e2607e" lid="#b63c5c" />
        <Jar x={shelf.x + 70 * k} y={shelf.y} k={k} color="#f2c14e" lid="#d09a2a" />
        {layout.wide && (
          <g transform={`translate(${shelf.x + shelf.w - 26 * k} ${shelf.y}) scale(${k})`}>
            <path d="M-17 0 l5 -26 h24 l5 26Z" fill="#a8484a" />
            <ellipse cx="0" cy="-40" rx="17" ry="18" fill="#2f7f58" />
            <ellipse cx="-7" cy="-46" rx="9" ry="10" fill="#58a866" />
          </g>
        )}
      </g>
      {/* The lamp and its warm light. */}
      <g className="fml-lamp" style={{ transformOrigin: `${lampX}px 0px` }}>
      <path d={`M${lampX} 0 V${54 * k}`} stroke="#262e78" strokeWidth={4 * k} />
      <path d={`M${lampX - 200 * k} ${h} L${lampX - 22 * k} ${86 * k} H${lampX + 22 * k} L${lampX + 200 * k} ${h}Z`} fill="url(#fml-beam)" />
      <g transform={`translate(${lampX} 0) scale(${k})`}>
        <path d="M-30 90 Q-28 52 0 50 Q28 52 30 90Z" fill="#a8484a" />
        <path d="M4 50 Q28 52 30 90 H14 Q14 60 4 50Z" fill="#86363f" />
        <ellipse cx="0" cy="92" rx="16" ry="7" fill="#fff3a8" />
      </g>
      </g>
      <g transform={`translate(${m.x} ${m.feet}) scale(${m.scale})`}>
        <ellipse cx="0" cy="6" rx="150" ry="30" fill="#a8484a" />
        <ellipse cx="0" cy="6" rx="124" ry="23" fill="#e2607e" />
        <ellipse cx="0" cy="6" rx="96" ry="17" fill="#a8484a" />
        {children}
      </g>
    </svg>
  )
}

/** A number cookie: as many chocolate chips as it is worth. */
export function Cookie({ n }: { n: number }) {
  const r = 36
  return (
    <svg viewBox="-40 -40 80 84" aria-hidden focusable="false">
      <ellipse cx="2" cy="20" rx={r} ry="22" fill="#3a2530" opacity="0.28" />
      <circle r={r} fill="#c98f47" />
      <circle cy="-3" r={r * 0.93} fill="#ecbd6f" />
      <path d="M-25 -15 A31 31 0 0 1 4 -33" fill="none" stroke="#f8dc9c" strokeWidth="4.4" strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => {
        const a = -1.27 + (i / n) * 6.283
        return <circle key={i} cx={Math.cos(a) * r * 0.69} cy={-2 + Math.sin(a) * r * 0.67} r={n > 6 ? 3.2 : 3.8} fill="#6b4031" />
      })}
      <circle cy="-2" r={r * 0.46} fill="#fff6dc" />
      <text y="9" textAnchor="middle" className="fml-cookie-num">
        {n}
      </text>
    </svg>
  )
}

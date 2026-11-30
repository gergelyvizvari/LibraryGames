import type { ReactNode } from 'react'
import type { Present } from '../../kit/pet'

/**
 * The presents for the monster's room, drawn in the drawn monster's style: flat shapes, a lighter side and a darker
 * side, no outlines. Units match the monster (about 264 tall when grown). Floor things stand with their bottom middle
 * at 0,0; wall things hang with their middle at 0,0; the rug lies flat round 0,0.
 */
export interface Furniture {
  zone: 'floor' | 'wall' | 'flat'
  /** About how wide it is, for hit areas and keeping it inside the room. */
  w: number
  h: number
  /** Where it goes when it first arrives (fractions of its zone). */
  at: { x: number; y: number }
  art: ReactNode
}

const rug: Furniture = {
  zone: 'flat',
  w: 330,
  h: 80,
  at: { x: 0.5, y: 0.42 },
  art: (
    <g>
      {[-1, 1].map((s) =>
        [-14, -5, 4, 13].map((dy) => <path key={`${s}${dy}`} d={`M${s * 156} ${dy} l${s * 14} ${dy * 0.2}`} stroke="#fff6dc" strokeWidth="4" strokeLinecap="round" />),
      )}
      <ellipse rx="158" ry="38" fill="#23807c" />
      <ellipse rx="152" ry="34" cy="-3" fill="#3fb0a8" />
      <ellipse rx="122" ry="27" cy="-3" fill="#fff6dc" />
      <ellipse rx="96" ry="21" cy="-3" fill="#f2c14e" />
      <ellipse rx="70" ry="15" cy="-3" fill="#e2607e" />
      <ellipse rx="44" ry="9" cy="-3" fill="#fff6dc" />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2
        return <circle key={i} cx={Math.cos(a) * 109} cy={-3 + Math.sin(a) * 24} r="3.2" fill="#e2607e" />
      })}
    </g>
  ),
}

const lamp: Furniture = {
  zone: 'floor',
  w: 100,
  h: 250,
  at: { x: 0.97, y: 0.04 },
  art: (
    <g>
      <defs>
        <radialGradient id="pet-lamp-glow">
          <stop offset="0" stopColor="#fff3a8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff3a8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cy="-190" r="150" fill="url(#pet-lamp-glow)" className="pet-glow" />
      <ellipse cy="2" rx="40" ry="10" fill="#241a3c" opacity="0.25" />
      <ellipse cy="-4" rx="32" ry="10" fill="#5a3fc0" />
      <path d="M-32 -4 a32 10 0 0 0 64 0 v-6 a32 10 0 0 1 -64 0Z" fill="#45309a" />
      <rect x="-4.5" y="-196" width="9" height="190" rx="4.5" fill="#8364e4" />
      <rect x="0" y="-196" width="4.5" height="190" fill="#5a3fc0" opacity="0.6" />
      <ellipse cy="-178" rx="14" ry="6" fill="#fff8c0" />
      <path d="M-50 -182 L-30 -246 Q0 -252 30 -246 L50 -182 Q0 -172 -50 -182Z" fill="#f2c14e" />
      <path d="M12 -249 L30 -246 L50 -182 Q40 -180 28 -178Z" fill="#d89a2a" />
      <path d="M-40 -212 Q0 -204 40 -212" stroke="#fff6dc" strokeWidth="5" fill="none" opacity="0.8" />
      <path d="M-36 -238 L-24 -236" stroke="#fff8c0" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
    </g>
  ),
}

const picture: Furniture = {
  zone: 'wall',
  w: 130,
  h: 120,
  at: { x: 0.88, y: 0.38 },
  art: (
    <g>
      <path d="M-40 -46 L0 -70 L40 -46" stroke="#6b4031" strokeWidth="3" fill="none" />
      <circle cy="-70" r="5" fill="#6b4031" />
      <rect x="-64" y="-48" width="128" height="100" rx="10" fill="#241a3c" opacity="0.18" transform="translate(4 6)" />
      <rect x="-64" y="-48" width="128" height="100" rx="10" fill="#c98f47" />
      <rect x="-64" y="-48" width="128" height="100" rx="10" fill="none" stroke="#a66a2c" strokeWidth="5" opacity="0.5" />
      <rect x="-50" y="-34" width="100" height="72" rx="4" fill="#9fdcee" />
      <circle cx="26" cy="-14" r="11" fill="#fff3a8" />
      <path d="M-36 -18 a10 10 0 0 1 18 -4 a8 8 0 0 1 12 6 h-30Z" fill="#fff" />
      <path d="M-50 18 Q-24 -12 4 14 Q26 -2 50 16 V38 H-50Z" fill="#6aa84a" />
      <path d="M-50 26 Q-10 6 50 30 V38 H-50Z" fill="#44802f" />
      <path d="M-12 12 l10 -26 l10 26Z" fill="#8364e4" />
      <path d="M-2 -14 l10 26 h-6Z" fill="#5a3fc0" />
    </g>
  ),
}

const plant: Furniture = {
  zone: 'floor',
  w: 120,
  h: 200,
  at: { x: 0.02, y: 0.12 },
  art: (
    <g>
      <ellipse cy="2" rx="44" ry="10" fill="#241a3c" opacity="0.25" />
      {[
        [-34, -150, -40, '#3f9a5a'],
        [36, -150, 40, '#3f9a5a'],
        [-22, -176, -16, '#58b86a'],
        [24, -180, 18, '#58b86a'],
        [0, -196, 0, '#6cc97a'],
        [-44, -118, -64, '#58b86a'],
        [46, -116, 64, '#58b86a'],
      ].map(([x, y, r, c]) => (
        <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 52 C-26 28 -26 -18 0 -40 C26 -18 26 28 0 52Z" fill={c as string} />
          <path d="M0 48 V-30" stroke="#2f7f58" strokeWidth="3" opacity="0.6" />
          <path d="M0 52 C14 30 18 -10 0 -40 C26 -18 26 28 0 52Z" fill="#2f7f58" opacity="0.35" />
        </g>
      ))}
      <path d="M-34 0 L-42 -74 H42 L34 0Z" fill="#d9774f" />
      <path d="M10 0 L16 -74 H42 L34 0Z" fill="#b85a3a" />
      <rect x="-48" y="-90" width="96" height="20" rx="7" fill="#e98f6a" />
      <rect x="12" y="-90" width="36" height="20" rx="7" fill="#d9774f" />
      <path d="M-38 -44 H38" stroke="#f2c14e" strokeWidth="6" />
      {[-24, -8, 8, 24].map((x) => (
        <circle key={x} cx={x} cy="-44" r="4.5" fill="#fff6dc" />
      ))}
    </g>
  ),
}

const ball: Furniture = {
  zone: 'floor',
  w: 80,
  h: 80,
  at: { x: 0.82, y: 0.8 },
  art: (
    <g>
      <ellipse cy="2" rx="34" ry="8" fill="#241a3c" opacity="0.25" />
      <g transform="translate(0 -36)">
        <circle r="36" fill="#e2607e" />
        <path d="M0 -36 C22 -20 22 20 0 36 C12 20 12 -20 0 -36Z" fill="#f2c14e" />
        <path d="M0 -36 C-22 -20 -22 20 0 36 C-12 20 -12 -20 0 -36Z" fill="#54a0ff" />
        <path d="M-36 0 C-20 12 20 12 36 0 C20 22 -20 22 -36 0Z" fill="#fff6dc" opacity="0.9" />
        <path d="M14 -34 A36 36 0 0 1 36 0 A36 36 0 0 1 4 36 C24 20 26 -14 14 -34Z" fill="#241a3c" opacity="0.18" />
        <ellipse cx="-14" cy="-18" rx="9" ry="5" fill="#fff" opacity="0.75" transform="rotate(-35 -14 -18)" />
      </g>
    </g>
  ),
}

const bed: Furniture = {
  zone: 'floor',
  w: 240,
  h: 100,
  at: { x: 0.08, y: 0.82 },
  art: (
    <g>
      <ellipse cy="2" rx="118" ry="18" fill="#241a3c" opacity="0.25" />
      <ellipse cy="-36" rx="112" ry="42" fill="#c98f47" />
      <ellipse cy="-40" rx="96" ry="30" fill="#8a5a2c" />
      <ellipse cy="-36" rx="92" ry="26" fill="#f08aa6" />
      <ellipse cx="-50" cy="-48" rx="38" ry="18" fill="#fff6dc" />
      <ellipse cx="-56" cy="-52" rx="22" ry="8" fill="#fff" opacity="0.7" />
      <path d="M-10 -34 C20 -60 80 -56 96 -36 C80 -18 20 -14 -10 -34Z" fill="#8364e4" />
      {[
        [20, -42],
        [48, -46],
        [72, -38],
        [40, -30],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="4" fill="#fff6dc" />
      ))}
      <path d="M-112 -36 A112 42 0 0 0 112 -36 V-24 A112 42 0 0 1 -112 -24Z" fill="#a66a2c" />
      <path d="M-112 -36 A112 42 0 0 0 112 -36" stroke="#e0b06a" strokeWidth="6" fill="none" />
      {[-80, -40, 0, 40, 80].map((x) => (
        <path key={x} d={`M${x} ${-10 + Math.abs(x) * 0.08} v12`} stroke="#8a5a2c" strokeWidth="4" strokeLinecap="round" opacity="0.5" />
      ))}
    </g>
  ),
}

const bunting: Furniture = {
  zone: 'wall',
  w: 340,
  h: 70,
  at: { x: 0.5, y: 0 },
  art: (
    <g>
      <path d="M-170 -24 Q0 26 170 -24" stroke="#fff6dc" strokeWidth="4" fill="none" />
      {Array.from({ length: 9 }, (_, i) => {
        const t = (i + 0.5) / 9
        const x = -170 + t * 340
        const y = -24 + 2 * t * (1 - t) * 50
        const c = ['#e2607e', '#f2c14e', '#3fb0a8', '#8364e4', '#f0a646'][i % 5]
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M-15 0 H15 L0 30Z" fill={c} />
            <path d="M0 0 H15 L0 30Z" fill="#241a3c" opacity="0.15" />
          </g>
        )
      })}
    </g>
  ),
}

const shelf: Furniture = {
  zone: 'wall',
  w: 180,
  h: 110,
  at: { x: 0.7, y: 0.95 },
  art: (
    <g>
      {[
        [-74, 16, 56, '#e2607e'],
        [-56, 14, 64, '#3fb0a8'],
        [-40, 18, 50, '#f2c14e'],
        [-20, 12, 60, '#8364e4'],
        [-6, 16, 46, '#f0a646'],
      ].map(([x, w, h, c]) => (
        <g key={x as number}>
          <rect x={x as number} y={20 - (h as number)} width={w as number} height={h as number} rx="3" fill={c as string} />
          <rect x={(x as number) + 3} y={28 - (h as number)} width={(w as number) - 6} height="5" fill="#fff6dc" opacity="0.7" />
        </g>
      ))}
      <path d="M38 20 l12 -30 l12 30Z" fill="#54a0ff" />
      <circle cx="50" cy="-18" r="8" fill="#f2c14e" />
      <path d="M62 20 q8 -28 22 -20 q6 10 -4 20Z" fill="#f08aa6" />
      <rect x="-90" y="20" width="180" height="12" rx="5" fill="#b5825a" />
      <rect x="-90" y="28" width="180" height="5" fill="#8a5a3c" />
      <path d="M-64 33 v16 h16 Z M64 33 v16 h-16 Z" fill="#8a5a3c" />
    </g>
  ),
}

export const FURNITURE: Record<Present, Furniture> = { rug, lamp, picture, plant, ball, bed, bunting, shelf }

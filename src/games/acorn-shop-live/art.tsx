import { INK } from '../../kit/monster/skins'

/** An acorn coin: a little acorn with its value on it. Bigger values are bigger and shinier acorns. */
export const COIN_LOOK: Record<number, { r: number; body: string; light: string; cap: string }> = {
  1: { r: 30, body: '#c98f47', light: '#e3b06c', cap: '#7a4a24' },
  2: { r: 35, body: '#d9a04a', light: '#f0c36e', cap: '#8a5426' },
  5: { r: 42, body: '#f2c14e', light: '#ffe08a', cap: '#9a5e22' },
}

/** One acorn coin drawn around 0,0 (its middle). */
export function AcornCoin({ value }: { value: number }) {
  const c = COIN_LOOK[value] ?? COIN_LOOK[1]
  const r = c.r
  return (
    <g>
      <ellipse cx="0" cy={r * 0.98} rx={r * 0.8} ry={r * 0.16} fill="#3b2a18" opacity="0.18" />
      <path d={`M${-r * 0.86} ${-r * 0.2} C${-r * 0.9} ${r * 0.5} ${-r * 0.3} ${r * 0.95} 0 ${r} C${r * 0.3} ${r * 0.95} ${r * 0.9} ${r * 0.5} ${r * 0.86} ${-r * 0.2}Z`} fill={c.body} stroke="#fff6dc" strokeWidth={r * 0.12} strokeLinejoin="round" />
      <path d={`M${-r * 0.6} ${-r * 0.1} C${-r * 0.62} ${r * 0.4} ${-r * 0.3} ${r * 0.7} ${-r * 0.1} ${r * 0.8} C${-r * 0.4} ${r * 0.5} ${-r * 0.5} ${r * 0.2} ${-r * 0.6} ${-r * 0.1}Z`} fill={c.light} opacity="0.8" />
      <path d={`M${-r} ${-r * 0.22} C${-r} ${-r * 0.8} ${r} ${-r * 0.8} ${r} ${-r * 0.22} C${r * 0.6} ${-r * 0.06} ${-r * 0.6} ${-r * 0.06} ${-r} ${-r * 0.22}Z`} fill={c.cap} stroke="#fff6dc" strokeWidth={r * 0.12} strokeLinejoin="round" />
      {[-0.55, -0.2, 0.15, 0.5].map((k) => (
        <path key={k} d={`M${r * k} ${-r * 0.62} l${r * 0.14} ${r * 0.34}`} stroke="#000" strokeOpacity="0.18" strokeWidth={r * 0.06} strokeLinecap="round" />
      ))}
      <path d={`M0 ${-r * 0.66} q${r * 0.06} ${-r * 0.26} ${r * 0.22} ${-r * 0.32}`} fill="none" stroke={c.cap} strokeWidth={r * 0.13} strokeLinecap="round" />
      <text x="0" y={r * 0.62} textAnchor="middle" fontSize={r * 1.05} fontWeight="900" fill={INK} fontFamily="var(--font-display, inherit)">
        {value}
      </text>
    </g>
  )
}

/** The snacks the squirrel sells, each drawn around its bottom middle, about 90 tall. */
export const SNACK_ART = {
  apple: () => (
    <g>
      <path d="M0 -70 C-30 -86 -52 -66 -50 -40 C-48 -12 -26 4 0 -4 C26 4 48 -12 50 -40 C52 -66 30 -86 0 -70Z" fill="#e2564c" />
      <path d="M-34 -56 C-30 -66 -18 -70 -10 -66 C-22 -60 -28 -50 -30 -40Z" fill="#fff" opacity="0.45" />
      <path d="M0 -70 q2 -14 8 -20" fill="none" stroke="#6b4031" strokeWidth="6" strokeLinecap="round" />
      <path d="M8 -84 C22 -98 40 -92 42 -82 C28 -76 16 -78 8 -84Z" fill="#6aa84a" />
    </g>
  ),
  berries: () => (
    <g>
      <path d="M-50 -30 L50 -30 L42 0 L-42 0Z" fill="#c98f47" />
      <path d="M-50 -30 L50 -30" stroke="#a66a2c" strokeWidth="6" strokeLinecap="round" />
      <path d="M-40 -18 h80 M-34 -8 h68" stroke="#a66a2c" strokeWidth="3" opacity="0.6" />
      {[[-28, -40], [-8, -44], [12, -42], [30, -38], [-18, -58], [2, -60], [22, -56], [-6, -74], [12, -72]].map(([x, y]) => (
        <g key={`${x},${y}`}>
          <circle cx={x} cy={y} r="11" fill="#5b5bc8" />
          <circle cx={x - 3} cy={y - 4} r="3" fill="#fff" opacity="0.6" />
        </g>
      ))}
    </g>
  ),
  mushroom: () => (
    <g>
      <path d="M-14 -4 C-16 -26 -14 -40 -12 -48 L12 -48 C14 -40 16 -26 14 -4 C6 2 -6 2 -14 -4Z" fill="#fff1d8" />
      <path d="M-54 -46 C-54 -84 -26 -98 0 -98 C26 -98 54 -84 54 -46 C30 -38 -30 -38 -54 -46Z" fill="#e2564c" />
      {[[-30, -66, 8], [0, -82, 7], [26, -62, 9], [-8, -56, 5]].map(([x, y, r]) => (
        <circle key={`${x}`} cx={x} cy={y} r={r} fill="#fff6dc" />
      ))}
    </g>
  ),
  honey: () => (
    <g>
      <path d="M-34 -64 C-44 -50 -44 -12 -34 -2 C-20 4 20 4 34 -2 C44 -12 44 -50 34 -64Z" fill="#f2a72e" />
      <path d="M-26 -56 C-32 -44 -32 -20 -26 -10" fill="none" stroke="#ffd98a" strokeWidth="7" strokeLinecap="round" opacity="0.8" />
      <rect x="-38" y="-80" width="76" height="18" rx="6" fill="#c97a22" />
      <path d="M-38 -64 q10 12 20 0 q10 14 20 0 q10 10 18 0 q10 12 18 0" fill="#f2a72e" />
      <rect x="-18" y="-44" width="36" height="22" rx="5" fill="#fff6dc" />
      <path d="M-8 -33 l8 -6 l8 6 l-8 6Z" fill="#f2a72e" />
    </g>
  ),
  jam: () => (
    <g>
      <rect x="-32" y="-66" width="64" height="66" rx="14" fill="#d84a6a" />
      <rect x="-24" y="-58" width="12" height="48" rx="6" fill="#fff" opacity="0.3" />
      <path d="M-40 -66 L40 -66 L34 -88 L-34 -88Z" fill="#fff6dc" />
      <path d="M-40 -66 L-34 -88 L-26 -66 L-18 -88 L-10 -66 L-2 -88 L6 -66 L14 -88 L22 -66 L30 -88 L38 -66Z" fill="#e2607e" opacity="0.55" />
      <path d="M-34 -70 h68" stroke="#a66a2c" strokeWidth="4" strokeLinecap="round" />
      <path d="M0 -40 C-10 -50 -16 -40 -8 -30 L0 -22 L8 -30 C16 -40 10 -50 0 -40Z" fill="#fff6dc" />
    </g>
  ),
} as const

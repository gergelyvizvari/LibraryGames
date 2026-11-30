import { clamp } from '../../kit/random'

/** Room kept free at the top for the back button, the stage stars and the task line. */
const TOP = 128

/**
 * Where everything stands at the stall for a scene of `w` × `h` CSS pixels (the screen without the coin tray).
 * Upright: the stall fills the width and the customer waits in front of it. Wide: the stall sits right of middle
 * and the customer stands beside it on the grass.
 */
export function shopLayout(w: number, h: number) {
  const wide = w > h * 1.25
  const k = clamp(Math.min(w / (wide ? 820 : 400), h / (wide ? 440 : 620)), 0.65, 1.7)
  const ground = h - (wide ? 40 : 34) * k
  const stallW = Math.min(w - 24, (wide ? 420 : 360) * k)
  const cx = wide ? w * 0.56 : w / 2
  const x0 = cx - stallW / 2
  const x1 = cx + stallW / 2
  const counterTop = ground - (wide ? 96 : 118) * k
  // The awning's stripes reach 58k above this line; they stay clear of the task strip.
  const awning = Math.max(TOP + 64 * k, counterTop - (wide ? 250 : 270) * k)
  // The squirrel shows from its paws (70 up) to its ear tips (345 up) between the counter and the awning.
  const keeperScale = clamp((counterTop - awning) / (wide ? 300 : 380), 0.4, 1.1)
  return {
    w,
    h,
    k,
    wide,
    ground,
    stall: { x0, x1, cx, w: stallW },
    counterTop,
    awning,
    keeper: { x: x0 + stallW * 0.66, feet: counterTop + 60 * keeperScale, scale: keeperScale },
    snack: { x: x0 + stallW * 0.34, y: counterTop + 2 * k, scale: 0.62 * k },
    tag: { x: x0 + stallW * 0.13, y: awning + 6 * k, k: 0.9 * k },
    /** Coins paid so far lie in a row on the counter, in front of the squirrel. */
    paid: { x: x0 + stallW * 0.46, y: counterTop - 14 * k, w: stallW * 0.52, k: 0.5 * k },
    customer: wide
      ? { x: Math.max(70 * k, x0 - 120 * k), feet: ground - 4 * k, scale: 0.5 * k }
      : { x: x0 + 58 * k, feet: ground + 6 * k, scale: 0.36 * k },
  }
}

export type ShopLayout = ReturnType<typeof shopLayout>

function Tree({ x, y, s, dark }: { x: number; y: number; s: number; dark?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-10" y="-60" width="20" height="62" rx="6" fill={dark ? '#7a5a3a' : '#8a6a44'} />
      <circle cx="0" cy="-96" r="48" fill={dark ? '#4f9a5c' : '#64b06a'} />
      <circle cx="-34" cy="-70" r="32" fill={dark ? '#4f9a5c' : '#64b06a'} />
      <circle cx="34" cy="-72" r="34" fill={dark ? '#468c52' : '#5aa462'} />
      <circle cx="-14" cy="-116" r="20" fill="#fff" opacity="0.12" />
    </g>
  )
}

/** Sky, hills, trees, grass and the back of the stall: everything behind the squirrel. */
export function ShopBack({ l }: { l: ShopLayout }) {
  const { w, h, k, ground, stall, counterTop, awning } = l
  const posts = [stall.x0 + 10 * k, stall.x1 - 10 * k]
  return (
    <g>
      <defs>
        <linearGradient id="asl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd3f0" />
          <stop offset="1" stopColor="#d8f1f7" />
        </linearGradient>
        <linearGradient id="asl-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a6d46a" />
          <stop offset="1" stopColor="#86bf52" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill="url(#asl-sky)" />
      <circle cx={w * 0.86} cy={TOP + 10 * k} r={34 * k} fill="#fff3a8" />
      <circle cx={w * 0.86} cy={TOP + 10 * k} r={50 * k} fill="#fff3a8" opacity="0.35" />
      <g className="asl-cloud">
        <circle cx={w * 0.16} cy={TOP + 30 * k} r={22 * k} fill="#fff" />
        <circle cx={w * 0.16 + 26 * k} cy={TOP + 24 * k} r={28 * k} fill="#fff" />
        <circle cx={w * 0.16 + 54 * k} cy={TOP + 32 * k} r={18 * k} fill="#fff" />
      </g>
      {/* Far hills and the forest edge. */}
      <path d={`M0 ${ground - 150 * k} Q${w * 0.25} ${ground - 230 * k} ${w * 0.5} ${ground - 160 * k} T${w} ${ground - 170 * k} V${ground} H0Z`} fill="#bfe39a" />
      {Array.from({ length: Math.ceil(w / (90 * k)) + 1 }, (_, i) => (
        <Tree key={i} x={i * 90 * k + ((i * 37) % 30) * k} y={ground - 70 * k} s={0.75 * k * (0.85 + ((i * 53) % 30) / 100)} dark />
      ))}
      <rect y={ground - 74 * k} width={w} height={h} fill="url(#asl-grass)" />
      {Array.from({ length: Math.ceil(w / (46 * k)) }, (_, i) => (
        <path key={i} d={`M${i * 46 * k + 10 * k} ${ground - 70 * k + ((i * 29) % 40) * k} q${3 * k} ${-10 * k} ${6 * k} 0 q${3 * k} ${-12 * k} ${6 * k} 0`} fill="none" stroke="#6aa84a" strokeWidth={3 * k} strokeLinecap="round" opacity="0.6" />
      ))}
      <Tree x={w - 30 * k} y={ground - 30 * k} s={1.1 * k} />

      {/* The stall's back wall with shelves of acorns and jars. */}
      <rect x={stall.x0 + 14 * k} y={awning} width={stall.w - 28 * k} height={counterTop - awning} fill="#e8b878" />
      {Array.from({ length: Math.floor((stall.w - 28 * k) / (26 * k)) }, (_, i) => (
        <rect key={i} x={stall.x0 + 14 * k + i * 26 * k} y={awning} width={2 * k} height={counterTop - awning} fill="#c98f47" opacity="0.45" />
      ))}
      {[0.42, 0.72].map((f) => {
        const y = awning + (counterTop - awning) * f
        return (
          <g key={f}>
            <rect x={stall.x0 + 20 * k} y={y} width={stall.w - 40 * k} height={8 * k} rx={3 * k} fill="#a66a2c" />
            {Array.from({ length: Math.floor((stall.w - 60 * k) / (34 * k)) }, (_, i) => {
              const x = stall.x0 + 34 * k + i * 34 * k
              const kind = (i + Math.round(f * 10)) % 3
              return kind === 0 ? (
                <g key={i} transform={`translate(${x} ${y}) scale(${0.32 * k})`}>
                  <rect x="-24" y="-56" width="48" height="56" rx="12" fill={i % 2 ? '#d84a6a' : '#f2a72e'} />
                  <rect x="-28" y="-66" width="56" height="14" rx="5" fill="#fff6dc" />
                </g>
              ) : kind === 1 ? (
                <g key={i} transform={`translate(${x} ${y}) scale(${0.3 * k})`}>
                  <path d="M-34 -30 L34 -30 L28 0 L-28 0Z" fill="#c98f47" />
                  {[-16, 0, 16, -8, 8].map((ax, j) => (
                    <g key={j} transform={`translate(${ax} ${j < 3 ? -38 : -54})`}>
                      <ellipse cx="0" cy="4" rx="9" ry="11" fill="#c98f47" />
                      <path d="M-11 -2 C-11 -12 11 -12 11 -2Z" fill="#7a4a24" />
                    </g>
                  ))}
                </g>
              ) : (
                <g key={i} transform={`translate(${x} ${y}) scale(${0.3 * k})`}>
                  <circle cx="0" cy="-26" r="24" fill="#e2564c" />
                  <path d="M0 -50 q2 -10 6 -14" stroke="#6b4031" strokeWidth="5" fill="none" />
                </g>
              )
            })}
          </g>
        )
      })}
      {posts.map((x) => (
        <rect key={x} x={x - 8 * k} y={awning} width={16 * k} height={ground - awning} rx={5 * k} fill="#a66a2c" />
      ))}
    </g>
  )
}

/** The counter and the striped awning: drawn over the squirrel, so it stands behind the counter. */
export function ShopFront({ l }: { l: ShopLayout }) {
  const { k, ground, stall, counterTop, awning } = l
  const stripes = Math.max(6, Math.round(stall.w / (40 * k)))
  const sw = (stall.w + 28 * k) / stripes
  const ax0 = stall.x0 - 14 * k
  const scallop = Array.from({ length: stripes }, () => `q${sw / 2} ${22 * k} ${sw} 0`).join(' ')
  return (
    <g>
      {/* Counter. */}
      <rect x={stall.x0 - 6 * k} y={counterTop} width={stall.w + 12 * k} height={ground - counterTop} rx={8 * k} fill="#c98f47" />
      {Array.from({ length: 4 }, (_, i) => (
        <rect key={i} x={stall.x0 + 4 * k} y={counterTop + 26 * k + i * ((ground - counterTop - 34 * k) / 4)} width={stall.w - 8 * k} height={3 * k} fill="#a66a2c" opacity="0.5" />
      ))}
      <rect x={stall.x0 - 16 * k} y={counterTop - 8 * k} width={stall.w + 32 * k} height={20 * k} rx={7 * k} fill="#e0a85e" />
      <rect x={stall.x0 - 16 * k} y={counterTop + 6 * k} width={stall.w + 32 * k} height={6 * k} fill="#a66a2c" opacity="0.5" />
      {/* An acorn painted on the counter front: the shop's sign. */}
      <g transform={`translate(${stall.x0 + stall.w * 0.18} ${(counterTop + ground) / 2 + 8 * k}) scale(${0.7 * k})`}>
        <circle r="34" fill="#fff6dc" opacity="0.9" />
        <path d="M-16 -4 C-16 18 0 28 0 28 C0 28 16 18 16 -4Z" fill="#c98f47" />
        <path d="M-20 -4 C-20 -18 20 -18 20 -4 C12 -1 -12 -1 -20 -4Z" fill="#7a4a24" />
        <path d="M0 -15 q3 -8 9 -10" stroke="#7a4a24" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>

      {/* Awning: red and cream stripes with a scalloped edge. */}
      <g>
        {Array.from({ length: stripes }, (_, i) => (
          <path
            key={i}
            d={`M${ax0 + i * sw + 10 * k} ${awning - 58 * k} H${ax0 + (i + 1) * sw + 10 * k} L${ax0 + (i + 1) * sw} ${awning} q${-sw / 2} ${22 * k} ${-sw} 0Z`}
            fill={i % 2 ? '#fff6dc' : '#e2564c'}
          />
        ))}
        <path d={`M${ax0 + 10 * k} ${awning - 58 * k} H${ax0 + stripes * sw + 10 * k}`} stroke="#a63c34" strokeWidth={8 * k} strokeLinecap="round" />
        <path d={`M${ax0} ${awning} ${scallop}`} fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth={3 * k} />
      </g>
    </g>
  )
}

/** The price tag hanging from the awning on a string: a wooden board with an acorn and the price. */
export function PriceTag({ x, y, k, price }: { x: number; y: number; k: number; price: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="asl-tag" style={{ transformOrigin: '0 0' }}>
        <path d={`M0 0 L${-18 * k} ${34 * k} M0 0 L${18 * k} ${34 * k}`} stroke="#6b4031" strokeWidth={2.5 * k} />
        <circle r={4 * k} fill="#6b4031" />
        <rect x={-46 * k} y={30 * k} width={92 * k} height={58 * k} rx={12 * k} fill="#fff6dc" stroke="#a66a2c" strokeWidth={4 * k} />
        <g transform={`translate(${-20 * k} ${60 * k}) scale(${0.5 * k})`}>
          <path d="M-16 -4 C-16 18 0 28 0 28 C0 28 16 18 16 -4Z" fill="#c98f47" />
          <path d="M-20 -4 C-20 -18 20 -18 20 -4 C12 -1 -12 -1 -20 -4Z" fill="#7a4a24" />
        </g>
        <text key={price} className="asl-price asl-pop" x={14 * k} y={73 * k} textAnchor="middle" fontSize={40 * k}>
          {price}
        </text>
      </g>
    </g>
  )
}

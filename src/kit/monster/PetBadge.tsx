import { INK, skins } from './skins'

/** The player's monster as a little round face, for buttons and the end of a stage. */
export function PetBadge({ skin, className }: { skin: number; className?: string }) {
  const s = skins[skin % skins.length]
  return (
    <svg className={className} viewBox="-50 -56 100 100" aria-hidden focusable="false">
      <path d="M-30 -30 Q-40 -52 -24 -56 Q-20 -44 -16 -36Z M30 -30 Q40 -52 24 -56 Q20 -44 16 -36Z" fill={s.horn} />
      <ellipse cy="0" rx="42" ry="40" fill={s.body} />
      <path d="M14 -38 Q40 -30 42 0 Q40 26 16 38 Q30 12 28 -6 Q26 -26 14 -38Z" fill={s.dark} opacity="0.5" />
      <ellipse cx="-20" cy="-22" rx="12" ry="7" fill={s.light} opacity="0.6" transform="rotate(-30 -20 -22)" />
      {[-15, 15].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-6" r="11" fill="#fff" />
          <circle cx={x + 1} cy="-5" r="7" fill={INK} />
          <circle cx={x - 2} cy="-9" r="2.8" fill="#fff" />
        </g>
      ))}
      <path d="M-12 12 Q0 26 12 12 Q0 16 -12 12Z" fill={INK} />
      <path d="M-6 13.5 l3 4.5 l3 -4.5Z" fill="#fff" />
      <ellipse cx="-27" cy="8" rx="6" ry="5" fill="#f08aa6" opacity="0.7" />
      <ellipse cx="27" cy="8" rx="6" ry="5" fill="#f08aa6" opacity="0.7" />
    </svg>
  )
}

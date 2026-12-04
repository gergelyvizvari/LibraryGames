import type { Skill } from '../../kit/types'

type SVGProps = React.SVGAttributes<SVGSVGElement>

const common = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function paths(skill: Skill): React.ReactNode {
  switch (skill) {
    case 'memory':
      // Two playing cards with pips
      return (
        <>
          <rect x="3" y="5" width="8" height="12" rx="0.8" {...common} />
          <circle cx="6" cy="8" r="1.2" fill="currentColor" />
          <circle cx="8" cy="13" r="1.2" fill="currentColor" />
          <rect x="13" y="7" width="8" height="12" rx="0.8" {...common} />
          <circle cx="16" cy="10" r="1.2" fill="currentColor" />
          <circle cx="18" cy="15" r="1.2" fill="currentColor" />
        </>
      )
    case 'reflexes':
      // Lightning bolt
      return <path d="M12 2 L6 10 L10 10 L8 22 L18 8 L14 8 L16 2 Z" {...common} fill="currentColor" />
    case 'language':
      // Speech bubble with 'A'
      return (
        <>
          <path d="M4 6 L4 16 Q4 19 7 19 L16 19 L19 22 L16 19 L17 19 Q20 19 20 16 L20 6 Q20 3 17 3 L7 3 Q4 3 4 6 Z" {...common} />
          <path d="M9 15 l3 -7 3 7 M10 13 h4" {...common} />
        </>
      )
    case 'focus':
      // Bullseye
      return (
        <>
          <circle cx="12" cy="12" r="2" {...common} fill="currentColor" />
          <circle cx="12" cy="12" r="6" {...common} />
          <circle cx="12" cy="12" r="10" {...common} />
        </>
      )
    case 'maths':
      // Plus and equals
      return (
        <>
          <path d="M4 12 L10 12 M7 9 L7 15" {...common} />
          <path d="M14 10 L20 10 M14 14 L20 14" {...common} />
        </>
      )
    case 'reading':
      // Simple open book
      return (
        <>
          <path d="M12 4 L4 6 L4 18 L12 20 L20 18 L20 6 L12 4 Z M12 4 L12 20" {...common} />
        </>
      )
    case 'typing':
      // Keyboard with key dots and spacebar
      return (
        <>
          <rect x="2" y="7" width="20" height="12" rx="1.5" {...common} />
          <circle cx="5" cy="10" r="1" fill="currentColor" />
          <circle cx="8" cy="10" r="1" fill="currentColor" />
          <circle cx="11" cy="10" r="1" fill="currentColor" />
          <circle cx="14" cy="10" r="1" fill="currentColor" />
          <circle cx="17" cy="10" r="1" fill="currentColor" />
          <circle cx="20" cy="10" r="1" fill="currentColor" />
          <circle cx="5" cy="13" r="1" fill="currentColor" />
          <circle cx="8" cy="13" r="1" fill="currentColor" />
          <circle cx="11" cy="13" r="1" fill="currentColor" />
          <circle cx="14" cy="13" r="1" fill="currentColor" />
          <circle cx="17" cy="13" r="1" fill="currentColor" />
          <line x1="5" y1="16" x2="19" y2="16" {...common} />
        </>
      )
    case 'logic':
      // Jigsaw puzzle piece
      return (
        <path
          d="M4 4h5a3 3 0 1 1 6 0h5v5a3 3 0 1 0 0 6v5h-5a3 3 0 1 0-6 0H4v-5a3 3 0 1 1 0-6V4Z"
          {...common}
        />
      )
    case 'spatial':
      // Circle, square, triangle grouping
      return (
        <>
          <circle cx="7" cy="10" r="4" {...common} />
          <rect x="11" y="6" width="6" height="6" {...common} />
          <path d="M18 15 L20 11 L22 15 Z" {...common} fill="currentColor" />
        </>
      )
    case 'geography':
      // Globe with equator and poles
      return (
        <>
          <circle cx="12" cy="12" r="9" {...common} />
          <ellipse cx="12" cy="12" rx="4" ry="9" {...common} />
          <line x1="3" y1="12" x2="21" y2="12" {...common} />
        </>
      )
    default:
      const _exhaustive: never = skill
      return _exhaustive
  }
}

/**
 * Renders a category glyph for a skill.
 * Single SVG with viewBox 0 0 24 24, aria-hidden by default.
 */
export function CategoryGlyph({
  skill,
  className,
  ...props
}: SVGProps & { skill: Skill; className?: string }) {
  return (
    <svg
      className={`category-glyph ${className || ''}`}
      viewBox="0 0 24 24"
      aria-hidden
      {...props}
    >
      {paths(skill)}
    </svg>
  )
}

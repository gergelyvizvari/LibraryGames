/**
 * Uniform outline SVG glyphs for launcher toolbar: album, sound/muted, share, support.
 * Cream currentColor, viewBox 24, strokeWidth 1.8, fillnone, rounded stroke joins.
 */

export type LauncherGlyphKind = 'album' | 'sound' | 'muted' | 'share' | 'support'

interface LauncherToolGlyphProps {
  kind: LauncherGlyphKind
  className?: string
}

export function LauncherToolGlyph({ kind, className = '' }: LauncherToolGlyphProps) {
  const baseProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  }

  switch (kind) {
    case 'album':
      return (
        <svg {...baseProps} className={`launcher-tool-glyph launcher-album ${className}`}>
          <path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4z" />
          <path d="M12 5v15" />
          <path d="M7 8h2" />
          <path d="M15 8h2" />
          <path d="M7 11h2" />
          <path d="M15 11h2" />
        </svg>
      )
    case 'sound':
      return (
        <svg {...baseProps} className={`launcher-tool-glyph launcher-sound ${className}`}>
          <path d="M4 9h4l5-4v14l-5-4H4z" />
          <path d="M16 9a5 5 0 0 1 0 6" />
          <path d="M19 6a9 9 0 0 1 0 12" />
        </svg>
      )
    case 'muted':
      return (
        <svg {...baseProps} className={`launcher-tool-glyph launcher-muted ${className}`}>
          <path d="M4 9h4l5-4v14l-5-4H4z" />
          <path d="m17 9 5 6m0-6-5 6" />
        </svg>
      )
    case 'share':
      return (
        <svg {...baseProps} className={`launcher-tool-glyph launcher-share ${className}`}>
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="m8.2 10.7 7.6-4.4m-7.6 7 7.6 4.4" />
        </svg>
      )
    case 'support':
      return (
        <svg {...baseProps} className={`launcher-tool-glyph launcher-support ${className}`}>
          <path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
          <path d="M17 9h2a3 3 0 0 1 0 6h-2" />
          <path d="M7 5V3m5 2V3" />
          <path d="M8 12c0-2 2-2 2.5-.5C11 10 13 10 13 12c0 1.5-2.5 3-2.5 3S8 13.5 8 12z" />
        </svg>
      )
    default:
      return null
  }
}

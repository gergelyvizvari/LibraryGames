/** A small paper lantern, drawn in the current text colour: the adventure's sign on buttons that lead to the forest. */
export function LanternGlyph({ className = 'lantern-glyph' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden focusable="false">
      <path d="M12 1.5v2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="8.5" y="4" width="7" height="2.4" rx="1" fill="currentColor" />
      <path d="M7 8.2C7 6.9 8 6.4 9 6.4h6c1 0 2 .5 2 1.8v9c0 1.3-1 1.8-2 1.8H9c-1 0-2-.5-2-1.8z" fill="currentColor" opacity="0.35" />
      <path d="M7 8.2C7 6.9 8 6.4 9 6.4h6c1 0 2 .5 2 1.8v9c0 1.3-1 1.8-2 1.8H9c-1 0-2-.5-2-1.8z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 10.2c1.4 1.4 1.6 2.6 0 4.4-1.6-1.8-1.4-3 0-4.4z" fill="currentColor" />
      <rect x="8.5" y="19" width="7" height="2.4" rx="1" fill="currentColor" />
    </svg>
  )
}

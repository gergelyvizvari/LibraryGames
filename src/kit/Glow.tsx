/**
 * The storybook glow over a painted scene: a warm light that slowly breathes and small golden sparkles drifting up
 * and twinkling, like the dust in a sunbeam. Pure decoration: it never catches a tap, and it rests when the child's
 * device asks for less motion.
 */
const SPARKS = Array.from({ length: 28 }, (_, i) => {
  // A fixed scatter (no randomness), so the scene looks the same on every visit.
  const x = (i * 37 + 11) % 100
  const y = 20 + ((i * 53) % 70)
  return { x, y, size: 10 + ((i * 7) % 14), delay: -((i * 1.7) % 9), dur: 7 + ((i * 3) % 6) }
})

export function Glow({ at = { x: 60, y: 45 } }: { at?: { x: number; y: number } }) {
  return (
    <div className="glow" aria-hidden style={{ '--glow-x': `${at.x}%`, '--glow-y': `${at.y}%` } as React.CSSProperties}>
      <div className="glow-light" />
      {SPARKS.map((s, i) => (
        <svg
          key={i}
          className="glow-spark"
          viewBox="-10 -10 20 20"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.size, height: s.size, animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }}
        >
          <path d="M0 -10 Q1.2 -1.2 10 0 Q1.2 1.2 0 10 Q-1.2 1.2 -10 0 Q-1.2 -1.2 0 -10Z" fill="#fff3c4" />
        </svg>
      ))}
    </div>
  )
}

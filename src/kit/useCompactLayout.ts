import { useEffect, useState } from 'react'

/**
 * Detects if compact layout should be used based on viewport.
 * Compact layout: width <= 600px or height <= 500px
 */
export function useCompactLayout() {
  const [compact, setCompact] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.innerWidth <= 600 || window.innerHeight <= 500
  })

  useEffect(() => {
    const handleResize = () => {
      setCompact(window.innerWidth <= 600 || window.innerHeight <= 500)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return compact
}

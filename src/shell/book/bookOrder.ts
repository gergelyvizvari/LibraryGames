/** Seed 20 games from BookHome BOOK_GAMES, in original order. */
export const seed20 = [
  'feed-monster', 'acorn-shop', 'puppy-spots', 'rainbow-mix', 'pegasus-post', 'hedgehog-post', 'color-sort',
  'forest-feast', 'clock-catch', 'how-many', 'bridge-builder', 'shadow-match', 'pair-rush', 'animal-sounds',
  'rhyme-time', 'story-order', 'country-map', 'uk-map', 'continent-sort', 'firefly-night',
]

/**
 * Returns the default book order: seed20 known games, then all other validIds appended.
 * Preserves order of unknowns.
 */
export function defaultBookOrder(validIds: string[]): string[] {
  const validSet = new Set(validIds)
  const ordered = seed20.filter(id => validSet.has(id))
  const others = validIds.filter(id => !seed20.includes(id))
  return [...ordered, ...others]
}

/**
 * Sanitizes saved order: removes unknown/duplicate IDs, appends any new validIds.
 * Never drops a valid game. Maintains order of valid IDs that are already in the saved array.
 */
export function sanitizeOrder(saved: string[], validIds: string[]): string[] {
  const validSet = new Set(validIds)
  const seen = new Set<string>()
  const ordered: string[] = []

  // Keep valid games from saved, in order, no duplicates
  for (const id of saved) {
    if (validSet.has(id) && !seen.has(id)) {
      ordered.push(id)
      seen.add(id)
    }
  }

  // Append any new valid games not yet in the order
  for (const id of validIds) {
    if (!seen.has(id)) {
      ordered.push(id)
      seen.add(id)
    }
  }

  return ordered
}

/**
 * Returns a new order with the game moved to targetIndex (pure function).
 * If id not found or index out of bounds, returns original order unchanged.
 */
export function moveGame(order: string[], id: string, targetIndex: number): string[] {
  const idx = order.indexOf(id)
  if (idx === -1 || targetIndex < 0 || targetIndex >= order.length) {
    return order
  }
  if (idx === targetIndex) {
    return order
  }

  const result = [...order]
  result.splice(idx, 1)
  result.splice(targetIndex, 0, id)
  return result
}

const ORDER_KEY = 'lg.book.order.v1'
const PAGE_KEY = 'lg.book.page.v1'

/**
 * Loads book order from localStorage, or returns undefined if missing/corrupt.
 * Tolerates blocked/unavailable storage gracefully.
 */
export function loadOrder(): string[] | undefined {
  try {
    const raw = localStorage.getItem(ORDER_KEY)
    if (!raw) return undefined
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || !parsed.every(x => typeof x === 'string')) {
      return undefined
    }
    return parsed
  } catch {
    return undefined
  }
}

/**
 * Saves book order to localStorage. Silently fails if storage is blocked/unavailable.
 */
export function saveOrder(order: string[]): void {
  try {
    localStorage.setItem(ORDER_KEY, JSON.stringify(order))
  } catch {
    // Storage blocked, quota exceeded, or unavailable: silently ignore
  }
}

/**
 * Loads current page index from localStorage, or returns 0 if missing/corrupt.
 * Tolerates blocked/unavailable storage gracefully.
 */
export function loadPage(): number {
  try {
    const raw = localStorage.getItem(PAGE_KEY)
    if (!raw) return 0
    const num = parseInt(raw, 10)
    if (!Number.isInteger(num) || num < 0) return 0
    return num
  } catch {
    return 0
  }
}

/**
 * Saves current page index to localStorage. Silently fails if storage is blocked/unavailable.
 */
export function savePage(page: number): void {
  try {
    localStorage.setItem(PAGE_KEY, String(page))
  } catch {
    // Storage blocked, quota exceeded, or unavailable: silently ignore
  }
}

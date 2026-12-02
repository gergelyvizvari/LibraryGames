/**
 * Explorer Valley: an optional second adventure region. Eight geography-themed games
 * across four stations on a single illustrated painting. Free access from start; replay
 * allowed; completion is independent of the Lantern Forest chapter.
 */

export type StationId = 'camp' | 'atlas' | 'travels' | 'lookout'

export interface ValleyStation {
  id: StationId
  /** Two expedition games at this station, in display order. */
  games: readonly [string, string]
  /** Station marker position on the painting (% of painting dimensions). */
  marker: { x: number; y: number }
  /** Fox standing position at this station (% of painting, h = % of height). */
  fox: { x: number; y: number; h: number }
  /** Fox faces left when at this station. */
  foxFlipped: boolean
}

/** Default fox position at the path junction when no station is selected. */
export const VALLEY_JUNCTION = { x: 49, y: 83, h: 18 }

/** Four stations with their game pairs and painting coordinates. */
export const STATIONS: ValleyStation[] = [
  {
    id: 'atlas',
    games: ['blind-map', 'flag-friends'],
    marker: { x: 26, y: 25 },
    fox: { x: 32, y: 38, h: 13 },
    foxFlipped: true,
  },
  {
    id: 'travels',
    games: ['country-map', 'uk-map'],
    marker: { x: 76, y: 26 },
    fox: { x: 69, y: 39, h: 13 },
    foxFlipped: false,
  },
  {
    id: 'camp',
    games: ['puppy-spots', 'continent-sort'],
    marker: { x: 17, y: 64 },
    fox: { x: 32, y: 77, h: 18 },
    foxFlipped: true,
  },
  {
    id: 'lookout',
    games: ['river-mountain', 'capital-match'],
    marker: { x: 81, y: 65 },
    fox: { x: 64, y: 77, h: 18 },
    foxFlipped: false,
  },
]

/** All 8 expedition game IDs in a Set, for O(1) validation. */
export const VALLEY_GAMES = new Set(STATIONS.flatMap((s) => [...s.games]))

export function stationById(id: StationId): ValleyStation {
  return STATIONS.find((s) => s.id === id)!
}

export function stationOfGame(gameId: string): StationId | undefined {
  return STATIONS.find((s) => s.games.includes(gameId))?.id
}

// --- Fox routing: waypoint branches from junction to each station ---

/**
 * Waypoints outward from the junction to each station along the painted path.
 * Does NOT include the final fox-stop position (the station's fox property); the
 * walk controller appends that as the last step.
 */
const BRANCHES: Record<StationId, Array<{ x: number; y: number; h: number }>> = {
  atlas:   [{ x: 43, y: 70, h: 17 }, { x: 33, y: 60, h: 16 }, { x: 21, y: 53, h: 15 }, { x: 18, y: 47, h: 14 }, { x: 24, y: 40, h: 13 }],
  camp:    [{ x: 38, y: 80, h: 18 }],
  travels: [{ x: 60, y: 74, h: 17 }, { x: 68, y: 63, h: 16 }, { x: 75, y: 52, h: 15 }, { x: 70, y: 43, h: 14 }],
  lookout: [{ x: 60, y: 74, h: 17 }],
}

/**
 * Intermediate waypoints for the fox to travel from one station (or null=junction)
 * to another. Does NOT include the final fox-stop position.
 */
export function valleyFoxRoute(
  from: StationId | null,
  to: StationId,
): Array<{ x: number; y: number; h: number }> {
  if (from === to) return []

  if (from === null) {
    return [...BRANCHES[to]]
  }

  const brFrom = BRANCHES[from]
  const brTo = BRANCHES[to]

  // Shared prefix: travels and lookout both start with (60,74,17)
  let shared = 0
  for (let i = 0; i < Math.min(brFrom.length, brTo.length); i++) {
    if (brFrom[i].x === brTo[i].x && brFrom[i].y === brTo[i].y && brFrom[i].h === brTo[i].h) shared = i + 1
    else break
  }

  const path: Array<{ x: number; y: number; h: number }> = []

  if (shared > 0) {
    // Shortcut through the shared junction, skipping the full roundtrip to main junction
    for (let i = brFrom.length - 1; i >= shared; i--) path.push(brFrom[i])
    path.push(brFrom[shared - 1])
    for (let i = shared; i < brTo.length; i++) path.push(brTo[i])
  } else {
    // Via main junction
    for (let i = brFrom.length - 1; i >= 0; i--) path.push(brFrom[i])
    path.push(VALLEY_JUNCTION)
    for (const wp of brTo) path.push(wp)
  }

  return path
}

// --- Completion state ---

export const VALLEY_KEY = 'lg.adventure.valley.v1'
const VALLEY_NAV_KEY = 'lg.adventure.valley.nav'
const VERSION = 1

export interface ValleyCompletion {
  /** Game IDs of discovered expedition activities, in discovery order. */
  completed: string[]
}

export interface ValleyNav {
  station: StationId | null
  game: string | null
}

export const freshValley = (): ValleyCompletion => ({ completed: [] })

const VALID_STATIONS = new Set(STATIONS.map((s) => s.id))

/** DEV-ONLY: override storage for the isolated review harness. */
let _storageOverride: Pick<Storage, 'getItem' | 'setItem'> | null = null
export function _setStorageForReview(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
  _storageOverride = storage
}

function safeStorage(): Pick<Storage, 'getItem' | 'setItem'> | undefined {
  if (_storageOverride) return _storageOverride
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

let memValley: ValleyCompletion = freshValley()
let memNav: ValleyNav = { station: null, game: null }

/** Reads and validates a stored valley completion; broken data starts fresh. */
export function parseValley(raw: string | null): ValleyCompletion {
  if (!raw) return freshValley()
  try {
    const data = JSON.parse(raw) as Record<string, unknown>
    if (!data || typeof data !== 'object' || data.v !== VERSION) return freshValley()
    const completed = Array.isArray(data.completed)
      ? [...new Set((data.completed as unknown[]).filter((g): g is string => typeof g === 'string' && VALLEY_GAMES.has(g)))]
      : []
    return { completed }
  } catch {
    return freshValley()
  }
}

export function loadValley(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): ValleyCompletion {
  if (!storage) return memValley
  try {
    const v = parseValley(storage.getItem(VALLEY_KEY) ?? null)
    if (v.completed.length >= memValley.completed.length) memValley = v
    return memValley
  } catch {
    return memValley
  }
}

export function saveValley(v: ValleyCompletion, storage: Pick<Storage, 'setItem'> | undefined = safeStorage()) {
  memValley = v
  try {
    storage?.setItem(VALLEY_KEY, JSON.stringify({ v: VERSION, completed: v.completed }))
  } catch {}
}

export function isDiscovered(v: ValleyCompletion, game: string): boolean {
  return v.completed.includes(game)
}

export function allDiscovered(v: ValleyCompletion): boolean {
  return v.completed.length >= VALLEY_GAMES.size
}

export function completeDiscovery(v: ValleyCompletion, game: string): ValleyCompletion {
  if (!VALLEY_GAMES.has(game)) return v
  if (v.completed.includes(game)) return v
  return { ...v, completed: [...v.completed, game] }
}

// --- Transient just-discovered state (shown once on return from expedition) ---

let justDiscovered: string | null = null

export function recordDiscovery(game: string): ValleyCompletion {
  const before = loadValley()
  const after = completeDiscovery(before, game)
  if (after !== before) {
    saveValley(after)
    justDiscovered = game
  }
  return after
}

export const peekJustDiscovered = () => justDiscovered
export function clearJustDiscovered() {
  justDiscovered = null
}

// --- Nav state: persisted so station/game survive reload after expedition ---

export function loadValleyNav(): ValleyNav {
  try {
    const raw = safeStorage()?.getItem(VALLEY_NAV_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      if (data && typeof data === 'object') {
        const station = typeof data.station === 'string' && VALID_STATIONS.has(data.station as StationId)
          ? (data.station as StationId)
          : null
        const game = typeof data.game === 'string' && VALLEY_GAMES.has(data.game)
          ? data.game
          : null
        const nav = { station, game }
        memNav = nav
        return nav
      }
    }
  } catch { /* fall through */ }
  return memNav
}

export function saveValleyNav(nav: ValleyNav) {
  memNav = nav
  try {
    safeStorage()?.setItem(VALLEY_NAV_KEY, JSON.stringify(nav))
  } catch {}
}

/** Reset all module-level state; for tests only. */
export function _resetValleyForTest() {
  justDiscovered = null
  memValley = freshValley()
  memNav = { station: null, game: null }
  _storageOverride = null
}

/**
 * The Lantern Festival adventure: twenty activities across five forest locations. The fox suggests them one by one (the
 * quest), but every activity is open from the start. Completion is set-based: each game is done or not, regardless of
 * order. Progress is stored under a versioned key; old six-mission saves migrate automatically.
 */

export type LocationId = 'village' | 'market' | 'meadow' | 'river' | 'hill'

export interface Activity {
  game: string
  location: LocationId
}

/** The twenty activities in narrative (quest) order: location by location, activity by activity. */
export const ACTIVITIES: Activity[] = [
  // Post office / village
  { game: 'hedgehog-post', location: 'village' },
  { game: 'story-order', location: 'village' },
  { game: 'opposites', location: 'village' },
  { game: 'word-families', location: 'village' },
  // Acorn market
  { game: 'acorn-shop', location: 'market' },
  { game: 'color-sort', location: 'market' },
  { game: 'how-many', location: 'market' },
  { game: 'even-odd', location: 'market' },
  // Rainbow meadow
  { game: 'rainbow-mix', location: 'meadow' },
  { game: 'busy-bees', location: 'meadow' },
  { game: 'balloon-pop', location: 'meadow' },
  { game: 'rhythm-copy', location: 'meadow' },
  // River crossing
  { game: 'bridge-builder', location: 'river' },
  { game: 'lily-pads', location: 'river' },
  { game: 'shadow-match', location: 'river' },
  { game: 'maze-dash', location: 'river' },
  // Lantern hill
  { game: 'forest-feast', location: 'hill' },
  { game: 'animal-sounds', location: 'hill' },
  { game: 'clock-catch', location: 'hill' },
  { game: 'firefly-night', location: 'hill' },
]

export interface LocationDef {
  id: LocationId
  /** Percentage of the painting width where the location's marker sits. */
  x: number
  /** Percentage of the painting height where the location's marker sits. */
  y: number
  /** Percentage position on the ground path where the fox stands when visiting this location on the world map. */
  fox: { x: number; y: number; h: number }
}

/** Five locations with fox standing positions on the ground path, scaled by perspective distance. */
export const LOCATIONS: LocationDef[] = [
  { id: 'village', x: 19.5, y: 36, fox: { x: 29, y: 60, h: 15 } },
  { id: 'market', x: 84, y: 28, fox: { x: 80.8, y: 47.9, h: 12 } },
  { id: 'meadow', x: 84.5, y: 57, fox: { x: 66.3, y: 63.1, h: 16 } },
  { id: 'river', x: 46.5, y: 42, fox: { x: 58.7, y: 47.9, h: 12 } },
  { id: 'hill', x: 60, y: 20, fox: { x: 60.1, y: 38.5, h: 10 } },
]

export const locationById = (id: LocationId) => LOCATIONS.find((l) => l.id === id)!

// --- Fox travel waypoints (painting %, river is the hub) ---

/** Waypoints from the river hub outward to each location. */
const BRANCHES: Record<LocationId, { x: number; y: number }[]> = {
  village: [
    { x: 55, y: 46 },
    { x: 48, y: 45 },
    { x: 41, y: 46 },
    { x: 36, y: 48 },
    { x: 34, y: 50 },
    { x: 33, y: 55 },
    { x: 34, y: 60 },
  ],
  river: [],
  hill: [{ x: 59.4, y: 42.4 }],
  market: [{ x: 65.6, y: 49.7 }, { x: 71.1, y: 51.1 }],
  meadow: [{ x: 65.6, y: 49.7 }, { x: 71.1, y: 53.4 }],
}

/** Intermediate waypoints for the fox to travel between two locations. Does not include start/end positions. */
export function foxRoute(from: LocationId, to: LocationId): { x: number; y: number }[] {
  if (from === to) return []

  const brFrom = BRANCHES[from]
  const brTo = BRANCHES[to]

  // Shared prefix: market and meadow share the junction waypoint from the hub
  let shared = 0
  for (let i = 0; i < Math.min(brFrom.length, brTo.length); i++) {
    if (brFrom[i].x === brTo[i].x && brFrom[i].y === brTo[i].y) shared = i + 1
    else break
  }

  const path: { x: number; y: number }[] = []

  if (shared > 0) {
    // Shortcut through the shared junction instead of detouring through the hub
    for (let i = brFrom.length - 1; i >= shared; i--) path.push(brFrom[i])
    path.push(brFrom[shared - 1])
    for (let i = shared; i < brTo.length; i++) path.push(brTo[i])
  } else {
    // Go from the source back to the river hub, then out to the destination
    for (let i = brFrom.length - 1; i >= 0; i--) path.push(brFrom[i])
    if (from !== 'river' && to !== 'river') {
      const hub = locationById('river')
      path.push({ x: hub.fox.x, y: hub.fox.y })
    }
    for (const wp of brTo) path.push(wp)
  }

  return path
}

/** Activities at a given location, in narrative order. */
export function activitiesAt(location: LocationId): Activity[] {
  return ACTIVITIES.filter((a) => a.location === location)
}

/** Activity marker anchor positions on each location's close-up painting (% of image). */
export const ACTIVITY_ANCHORS: Record<string, { x: number; y: number }> = {
  'hedgehog-post': { x: 22, y: 63 },
  'story-order': { x: 58, y: 70 },
  'opposites': { x: 65, y: 35 },
  'word-families': { x: 87, y: 42 },
  'acorn-shop': { x: 22, y: 62 },
  'color-sort': { x: 25, y: 38 },
  'how-many': { x: 81, y: 71 },
  'even-odd': { x: 82, y: 46 },
  'rainbow-mix': { x: 18, y: 63 },
  'busy-bees': { x: 19, y: 27 },
  'balloon-pop': { x: 83, y: 25 },
  'rhythm-copy': { x: 81, y: 60 },
  'bridge-builder': { x: 23, y: 31 },
  'lily-pads': { x: 19, y: 72 },
  'shadow-match': { x: 83, y: 38 },
  'maze-dash': { x: 78, y: 68 },
  'forest-feast': { x: 22, y: 69 },
  'animal-sounds': { x: 18, y: 41 },
  'clock-catch': { x: 84, y: 38 },
  'firefly-night': { x: 80, y: 72 },
}

/** Default fox standing position on each close-up painting (% of image). */
export const SCENE_FOX_DEFAULT: Record<LocationId, { x: number; y: number; h: number }> = {
  village: { x: 49, y: 57, h: 19 },
  market: { x: 48, y: 62, h: 19 },
  meadow: { x: 48, y: 60, h: 19 },
  river: { x: 61, y: 58, h: 19 },
  hill: { x: 51, y: 63, h: 19 },
}

/** Per-activity fox standing feet on each close-up painting (% of image). Independent from prop-marker anchors. */
export const ACTIVITY_FOX_FEET: Record<string, { x: number; y: number; h: number }> = {
  'hedgehog-post': { x: 43, y: 70, h: 19 },
  'story-order': { x: 76, y: 75, h: 19 },
  'opposites': { x: 57, y: 56, h: 19 },
  'word-families': { x: 77, y: 59, h: 19 },
  'acorn-shop': { x: 40, y: 64, h: 19 },
  'color-sort': { x: 43, y: 51, h: 19 },
  'how-many': { x: 64, y: 70, h: 19 },
  'even-odd': { x: 64, y: 54, h: 19 },
  'rainbow-mix': { x: 39, y: 63, h: 19 },
  'busy-bees': { x: 40, y: 47, h: 19 },
  'balloon-pop': { x: 58, y: 47, h: 19 },
  'rhythm-copy': { x: 58, y: 68, h: 19 },
  'bridge-builder': { x: 29, y: 39, h: 17 },
  'lily-pads': { x: 18, y: 59, h: 19 },
  'shadow-match': { x: 66, y: 54, h: 18 },
  'maze-dash': { x: 50, y: 76, h: 20 },
  'forest-feast': { x: 47, y: 70, h: 19 },
  'animal-sounds': { x: 36, y: 55, h: 19 },
  'clock-catch': { x: 70, y: 58, h: 19 },
  'firefly-night': { x: 63, y: 73, h: 19 },
}

// --- Scene path graphs: nodes connected by painted paths within a location visit ---

export interface SceneNode { x: number; y: number; h: number }

/** Named path-graph for the village scene. Forks from the central clearing to three branches. */
const VILLAGE_NODES: Record<string, SceneNode> = {
  central:    { x: 49, y: 57, h: 19 },
  leftFork:   { x: 43, y: 62, h: 19 },
  envelope:   { x: 43, y: 70, h: 19 },  // hedgehog-post stop
  sign:       { x: 57, y: 56, h: 19 },  // opposites stop
  rightFork:  { x: 73, y: 61, h: 19 },
  basket:     { x: 77, y: 59, h: 19 },  // word-families stop
  easel:      { x: 76, y: 75, h: 19 },  // story-order stop
}

const VILLAGE_EDGES: [string, string][] = [
  ['central', 'leftFork'], ['leftFork', 'envelope'],
  ['central', 'sign'],
  ['central', 'rightFork'], ['rightFork', 'basket'], ['rightFork', 'easel'],
]

/** Named path-graph for the river scene. Two banks connected only by the bridge. */
const RIVER_NODES: Record<string, SceneNode> = {
  rightHub:     { x: 61, y: 58, h: 19 },
  rightPath1:   { x: 64, y: 46, h: 16 },
  rightPath2:   { x: 66, y: 36, h: 14 },
  rightPath3:   { x: 70, y: 26, h: 12 },
  farBridge:    { x: 75, y: 20, h: 11 },
  bridgeDeck1:  { x: 62, y: 17, h: 11 },
  bridgeDeck2:  { x: 50, y: 17, h: 11 },
  bridgeDeck3:  { x: 40, y: 21, h: 12 },
  bridgeDeck4:  { x: 30, y: 28, h: 13 },
  leftStairs:   { x: 25, y: 36, h: 15 },
  plankStop:    { x: 29, y: 39, h: 17 },  // bridge-builder stop
  leftTrail1:   { x: 23, y: 41, h: 16 },
  leftTrail2:   { x: 18, y: 48, h: 17 },
  leftTrail3:   { x: 15, y: 55, h: 18 },
  lilyStop:     { x: 18, y: 59, h: 19 },  // lily-pads stop
  lanternStop:  { x: 66, y: 54, h: 18 },  // shadow-match stop
  mazeStop:     { x: 50, y: 76, h: 20 },  // maze-dash stop
}

const RIVER_EDGES: [string, string][] = [
  ['rightHub', 'rightPath1'], ['rightPath1', 'rightPath2'], ['rightPath2', 'rightPath3'],
  ['rightPath3', 'farBridge'], ['farBridge', 'bridgeDeck1'], ['bridgeDeck1', 'bridgeDeck2'],
  ['bridgeDeck2', 'bridgeDeck3'], ['bridgeDeck3', 'bridgeDeck4'], ['bridgeDeck4', 'leftStairs'],
  ['leftStairs', 'plankStop'],
  ['leftStairs', 'leftTrail1'], ['leftTrail1', 'leftTrail2'], ['leftTrail2', 'leftTrail3'], ['leftTrail3', 'lilyStop'],
  ['rightHub', 'lanternStop'],
  ['rightHub', 'mazeStop'],
]

/** Activity game → its scene graph node name (for village and river). */
const ACTIVITY_NODE: Record<string, string> = {
  'hedgehog-post': 'envelope',
  'story-order':   'easel',
  'opposites':     'sign',
  'word-families': 'basket',
  'bridge-builder': 'plankStop',
  'lily-pads':      'lilyStop',
  'shadow-match':   'lanternStop',
  'maze-dash':      'mazeStop',
}

/** Scene default → node name. */
const DEFAULT_NODE: Record<LocationId, string> = {
  village: 'central',
  river: 'rightHub',
  market: '_default',
  meadow: '_default',
  hill: '_default',
}

type SceneGraph = { nodes: Record<string, SceneNode>; adj: Map<string, string[]> }

function buildGraph(nodes: Record<string, SceneNode>, edges: [string, string][]): SceneGraph {
  const adj = new Map<string, string[]>()
  for (const name of Object.keys(nodes)) adj.set(name, [])
  for (const [a, b] of edges) {
    adj.get(a)!.push(b)
    adj.get(b)!.push(a)
  }
  return { nodes, adj }
}

const SCENE_GRAPHS: Partial<Record<LocationId, SceneGraph>> = {
  village: buildGraph(VILLAGE_NODES, VILLAGE_EDGES),
  river: buildGraph(RIVER_NODES, RIVER_EDGES),
}

function dist(a: SceneNode, b: SceneNode): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
}

/** BFS shortest path between two named nodes in a scene graph. Returns intermediate + destination nodes. */
function graphPath(graph: SceneGraph, fromName: string, toName: string): SceneNode[] {
  if (fromName === toName) return []
  const visited = new Set<string>([fromName])
  const parent = new Map<string, string>()
  const queue = [fromName]
  while (queue.length > 0) {
    const cur = queue.shift()!
    for (const nb of graph.adj.get(cur) ?? []) {
      if (visited.has(nb)) continue
      visited.add(nb)
      parent.set(nb, cur)
      if (nb === toName) {
        // Reconstruct path
        const path: string[] = []
        let n = toName
        while (n !== fromName) { path.push(n); n = parent.get(n)! }
        path.reverse()
        return path.map((name) => graph.nodes[name])
      }
      queue.push(nb)
    }
  }
  // No path found — direct move
  return [graph.nodes[toName]]
}

/** Find the graph node nearest to the given position (for interrupted mid-walk positions). */
function nearestNode(graph: SceneGraph, pos: { x: number; y: number }): string {
  let best = ''
  let bestDist = Infinity
  for (const [name, node] of Object.entries(graph.nodes)) {
    const d = dist(node, { ...pos, h: 0 } as SceneNode)
    if (d < bestDist) { bestDist = d; best = name }
  }
  return best
}

/**
 * Compute the scene-level fox route (within a location visit painting) from one position to another.
 * Uses the path graph for village and river; other locations use simple direct movement.
 * Returns intermediate waypoints + final destination with per-node heights.
 */
export function sceneRoute(
  location: LocationId,
  fromActivity: string | null,
  toActivity: string | null,
  currentPos?: { x: number; y: number },
): SceneNode[] {
  const graph = SCENE_GRAPHS[location]
  const dflt = SCENE_FOX_DEFAULT[location]

  // Target position
  const toFeet = toActivity ? ACTIVITY_FOX_FEET[toActivity] : null
  const target: SceneNode = toFeet ?? dflt

  if (!graph) {
    // No graph — direct move (market, meadow, hill)
    return [target]
  }

  // Determine start node
  let fromNode: string
  if (fromActivity && ACTIVITY_NODE[fromActivity]) {
    fromNode = ACTIVITY_NODE[fromActivity]
  } else if (currentPos) {
    fromNode = nearestNode(graph, currentPos)
  } else {
    fromNode = DEFAULT_NODE[location]
  }

  // Determine end node
  let toNode: string
  if (toActivity && ACTIVITY_NODE[toActivity]) {
    toNode = ACTIVITY_NODE[toActivity]
  } else {
    toNode = DEFAULT_NODE[location]
  }

  return graphPath(graph, fromNode, toNode)
}

/** Exported for tests: access the scene graph data. */
export const _sceneGraphs = SCENE_GRAPHS
export const _activityNode = ACTIVITY_NODE
export const _defaultNode = DEFAULT_NODE

// --- Progress ---

export const CHAPTER_KEY = 'lg.adventure.lantern.v1'
const VERSION = 2

export interface Chapter {
  /** Game IDs of completed activities, in the order they were completed. */
  completed: string[]
  /** The festival celebration has been shown once, so it does not replay on reload. */
  finaleSeen: boolean
}

export const fresh = (): Chapter => ({ completed: [], finaleSeen: false })

const VALID_GAMES = new Set(ACTIVITIES.map((a) => a.game))

/** The original six missions, for migrating v1 saves. */
const V1_GAMES = ['hedgehog-post', 'acorn-shop', 'rainbow-mix', 'bridge-builder', 'forest-feast', 'firefly-night']

/** Reads a stored chapter; v1 saves migrate, broken data starts fresh. */
export function parseChapter(raw: string | null): Chapter {
  if (!raw) return fresh()
  try {
    const data = JSON.parse(raw) as Record<string, unknown>
    if (!data || typeof data !== 'object') return fresh()

    // V1 → V2 migration: sequential done count → completed set.
    if (data.v === 1) {
      const done =
        typeof data.done === 'number' && Number.isInteger(data.done) ? Math.max(0, Math.min(V1_GAMES.length, data.done)) : 0
      return { completed: V1_GAMES.slice(0, done), finaleSeen: false }
    }

    if (data.v !== VERSION) return fresh()

    const completed = Array.isArray(data.completed)
      ? [...new Set((data.completed as unknown[]).filter((g): g is string => typeof g === 'string' && VALID_GAMES.has(g)))]
      : []
    const allDone = completed.length >= ACTIVITIES.length
    return { completed, finaleSeen: allDone && data.finaleSeen === true }
  } catch {
    return fresh()
  }
}

/** DEV-ONLY: override storage for the isolated review harness. All chapter/nav reads and writes go here when set. */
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

// --- In-memory fallback: retains progress during the session when localStorage throws ---

let memChapter: Chapter = fresh()

export function loadChapter(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): Chapter {
  if (!storage) return memChapter
  try {
    const ch = parseChapter(storage.getItem(CHAPTER_KEY) ?? null)
    // Only update memChapter if stored data has more progress;
    // when equal, merge finaleSeen so a session flag is never downgraded
    if (ch.completed.length > memChapter.completed.length) {
      memChapter = ch
    } else if (ch.completed.length === memChapter.completed.length) {
      memChapter = { completed: ch.completed, finaleSeen: ch.finaleSeen || memChapter.finaleSeen }
    }
    return memChapter
  } catch {
    return memChapter
  }
}

export function saveChapter(chapter: Chapter, storage: Pick<Storage, 'setItem'> | undefined = safeStorage()) {
  memChapter = chapter
  try {
    storage?.setItem(CHAPTER_KEY, JSON.stringify({ v: VERSION, completed: chapter.completed, finaleSeen: chapter.finaleSeen }))
  } catch {
    // storage full or blocked: memChapter keeps the session alive
  }
}

// --- Queries ---

export function isCompleted(chapter: Chapter, game: string): boolean {
  return chapter.completed.includes(game)
}

/** How many of a location's four activities are done. */
export function locationProgress(chapter: Chapter, locationId: LocationId): number {
  const done = new Set(chapter.completed)
  return ACTIVITIES.filter((a) => a.location === locationId && done.has(a.game)).length
}

export function locationComplete(chapter: Chapter, locationId: LocationId): boolean {
  return locationProgress(chapter, locationId) >= activitiesAt(locationId).length
}

export function finished(chapter: Chapter): boolean {
  return chapter.completed.length >= ACTIVITIES.length
}

/** The next suggested activity in narrative order (the first not yet completed). */
export function nextSuggested(chapter: Chapter): Activity | undefined {
  const done = new Set(chapter.completed)
  return ACTIVITIES.find((a) => !done.has(a.game))
}

/** The next incomplete activity at a specific location. */
export function nextAtLocation(chapter: Chapter, locationId: LocationId): Activity | undefined {
  const done = new Set(chapter.completed)
  return ACTIVITIES.find((a) => a.location === locationId && !done.has(a.game))
}

/** The location where the quest suggests going next. */
export function suggestedLocation(chapter: Chapter): LocationId {
  return nextSuggested(chapter)?.location ?? 'village'
}

// --- Mutations ---

export function completeActivity(chapter: Chapter, game: string): Chapter {
  if (!VALID_GAMES.has(game)) return chapter
  if (chapter.completed.includes(game)) return chapter
  return { ...chapter, completed: [...chapter.completed, game] }
}

// --- Transient module-level state (not persisted) ---

/** The activity finished just now, until the adventure map has shown its reward. */
let justLit: string | null = null

/** Records a finished adventure stage: adds the game to the completed set if not already there. */
export function recordMission(game: string): Chapter {
  const before = loadChapter()
  const after = completeActivity(before, game)
  if (after !== before) {
    saveChapter(after)
    justLit = game
  }
  return after
}

export const peekJustLit = () => justLit
export function clearJustLit() {
  justLit = null
}

/** Reset all module-level state; for tests only. */
export function _resetForTest() {
  justLit = null
  memChapter = fresh()
  memNav = { mode: 'quest', location: null, activity: null }
  _storageOverride = null
}

// --- Navigation state: persisted so visits survive reload ---

export type NavMode = 'quest' | 'explore'

export interface NavState {
  mode: NavMode
  location: LocationId | null
  activity: string | null
}

const NAV_KEY = 'lg.adventure.lantern.nav'
let memNav: NavState = { mode: 'quest', location: null, activity: null }

const VALID_LOCATIONS = new Set(LOCATIONS.map((l) => l.id))

export function loadNav(): NavState {
  try {
    const raw = safeStorage()?.getItem(NAV_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      if (data && typeof data === 'object') {
        const mode: NavMode = data.mode === 'explore' ? 'explore' : 'quest'
        const location = typeof data.location === 'string' && VALID_LOCATIONS.has(data.location as LocationId)
          ? (data.location as LocationId)
          : null
        const activity = typeof data.activity === 'string' && VALID_GAMES.has(data.activity)
          ? data.activity
          : null
        const nav = { mode, location, activity }
        memNav = nav
        return nav
      }
    }
  } catch { /* fall through */ }
  return memNav
}

export function saveNav(nav: NavState) {
  memNav = nav
  try {
    safeStorage()?.setItem(NAV_KEY, JSON.stringify(nav))
  } catch { /* in-memory only */ }
}

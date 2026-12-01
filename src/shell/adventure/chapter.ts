/**
 * Chapter 1 of the adventure, the Lantern Festival: six forest friends to help, one after the other. The fox shows the
 * next one; finished ones stay open to play again. Kept on the device under its own versioned key, apart from the
 * games' free-play progress, which the adventure never changes.
 */

export type Reward = 'mail' | 'shop' | 'bunting' | 'bridge' | 'cottage' | 'lanterns'

export interface Mission {
  /** The game played for this mission. */
  game: string
  /** Where the landmark is in the painting, in % of its width and height: the pin's tip points here. */
  x: number
  y: number
  /** The pin floats above its landmark, or sits to its left when the landmark touches the top of the painting. */
  left?: boolean
  /** The light that comes on in the forest once the mission is done. */
  reward: Reward
}

export const MISSIONS: Mission[] = [
  { game: 'hedgehog-post', x: 19.5, y: 36, reward: 'mail' },
  { game: 'acorn-shop', x: 84, y: 28, reward: 'shop' },
  { game: 'rainbow-mix', x: 84.5, y: 57, reward: 'bunting' },
  { game: 'bridge-builder', x: 46.5, y: 42, reward: 'bridge' },
  { game: 'forest-feast', x: 57.5, y: 21, reward: 'cottage' },
  { game: 'firefly-night', x: 77.6, y: 8.5, left: true, reward: 'lanterns' },
]

export const CHAPTER_KEY = 'lg.adventure.lantern.v1'
const VERSION = 1

export interface Chapter {
  /** How many missions are done, in order: the next mission is MISSIONS[done]. */
  done: number
  /** The closing celebration has been shown once, so coming back later does not play it again. */
  finaleSeen: boolean
}

export const fresh = (): Chapter => ({ done: 0, finaleSeen: false })

/** Reads a stored chapter; anything missing, broken or from another version starts the chapter fresh. */
export function parseChapter(raw: string | null): Chapter {
  if (!raw) return fresh()
  try {
    const data = JSON.parse(raw) as { v?: unknown; done?: unknown; finaleSeen?: unknown }
    if (!data || data.v !== VERSION) return fresh()
    const done = typeof data.done === 'number' && Number.isInteger(data.done) ? Math.max(0, Math.min(MISSIONS.length, data.done)) : 0
    return { done, finaleSeen: done === MISSIONS.length && data.finaleSeen === true }
  } catch {
    return fresh()
  }
}

export function loadChapter(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): Chapter {
  try {
    return parseChapter(storage?.getItem(CHAPTER_KEY) ?? null)
  } catch {
    return fresh()
  }
}

export function saveChapter(chapter: Chapter, storage: Pick<Storage, 'setItem'> | undefined = safeStorage()) {
  try {
    storage?.setItem(CHAPTER_KEY, JSON.stringify({ v: VERSION, done: chapter.done, finaleSeen: chapter.finaleSeen }))
  } catch {
    // storage full or blocked: the chapter simply lives until the page closes
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

export type MissionState = 'done' | 'next' | 'later'

export function missionState(chapter: Chapter, game: string): MissionState {
  const i = MISSIONS.findIndex((m) => m.game === game)
  if (i < 0) return 'later'
  return i < chapter.done ? 'done' : i === chapter.done ? 'next' : 'later'
}

export const nextMission = (chapter: Chapter): Mission | undefined => MISSIONS[chapter.done]
export const finished = (chapter: Chapter) => chapter.done >= MISSIONS.length

/**
 * A stage of `game` was played to its end. Only the waiting mission moves the chapter on: playing a finished one again
 * (or a later one opened by its link) changes nothing, so a leaf is never won twice.
 */
export function completeMission(chapter: Chapter, game: string): Chapter {
  return missionState(chapter, game) === 'next' ? { ...chapter, done: chapter.done + 1 } : chapter
}

/** The mission finished last, until the forest has shown its new light (once, as the child comes back). */
let justLit: string | null = null

/** Saves a finished stage of `game` to the stored chapter; returns the chapter as it is now. */
export function recordMission(game: string): Chapter {
  const before = loadChapter()
  const after = completeMission(before, game)
  if (after !== before) {
    saveChapter(after)
    justLit = game
  }
  return after
}

/** The mission whose light should come on now, if one was just finished. */
export const peekJustLit = () => justLit
/** The forest has shown it. */
export function clearJustLit() {
  justLit = null
}

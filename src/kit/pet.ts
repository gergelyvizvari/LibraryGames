import { clamp } from './random'

/**
 * The player's own monster: chosen and named once, it grows with every monster fed in the games, and lives in a
 * room the player furnishes with the presents the games send home. Kept on this device only, like the progress.
 */
export interface Pet {
  /** Index into the monsters' fur colours (kit/monster/skins). */
  skin: number
  name: string
  /** Every star it ever got. Its size comes from this. */
  stars: number
  /** Presents it got, oldest first (furniture ids). */
  items: string[]
  /** Where each placed present stands, as fractions of the room (0..1 across, 0..1 down its zone). */
  placed: Record<string, { x: number; y: number }>
  /** Presents not looked at yet: they wait in the box with a ribbon. */
  fresh?: string[]
  /** The size the child last saw it at home, so the room can celebrate when it has grown since. */
  shown?: number
}

const KEY = 'lg.pet.v1'

/** Stars needed for each size; the monster grows a little at every step. */
export const GROWTH = [0, 5, 15, 30, 50, 80, 120]

/** The presents, in the order the games hand them out. */
export const PRESENTS = ['rug', 'lamp', 'picture', 'plant', 'ball', 'bed', 'bunting', 'shelf'] as const
export type Present = (typeof PRESENTS)[number]

export function loadPet(): Pet | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<Pet>
    return typeof p.name === 'string' && typeof p.skin === 'number' ? ({ stars: 0, items: [], placed: {}, ...p } as Pet) : null
  } catch {
    return null
  }
}

function save(p: Pet) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p))
  } catch {
    // storage unavailable; the monster lives only for this visit
  }
}

export function adoptPet(skin: number, name: string): Pet {
  const pet: Pet = { skin, name: name.trim().slice(0, 16), stars: 0, items: [], placed: {} }
  save(pet)
  return pet
}

/** 0 for a baby, one more for every growth step reached. */
export function sizeOf(stars: number) {
  let s = 0
  while (s + 1 < GROWTH.length && stars >= GROWTH[s + 1]) s++
  return s
}

/** How big it is drawn: a small baby at first, a little bigger at every step. */
export const petScale = (stars: number) => 0.62 + sizeOf(stars) * 0.07

/** Stars still needed for the next size, and how far along it is (0..1); null once fully grown. */
export function nextGrowth(stars: number) {
  const s = sizeOf(stars)
  if (s + 1 >= GROWTH.length) return null
  const from = GROWTH[s]
  const to = GROWTH[s + 1]
  return { left: to - stars, part: clamp((stars - from) / (to - from), 0, 1), to }
}

/** Gives the pet stars. Returns the pet and whether it just grew; null when there is no pet yet. */
export function giveStars(n: number) {
  const pet = loadPet()
  if (!pet) return null
  const before = sizeOf(pet.stars)
  pet.stars += n
  save(pet)
  return { pet, grew: sizeOf(pet.stars) > before }
}

/** Sends the next present home. Returns its id, or null when there is no pet or it has every present already. */
export function givePresent(): Present | null {
  const pet = loadPet()
  if (!pet) return null
  const next = PRESENTS.find((p) => !pet.items.includes(p))
  if (!next) return null
  pet.items.push(next)
  pet.fresh = [...(pet.fresh ?? []), next]
  save(pet)
  return next
}

/** A present comes home with every this many stars. */
export const PRESENT_EVERY = 4

/**
 * A finished stage in any game: the monster gets its stars, and a present whenever the stars pass the next
 * multiple of PRESENT_EVERY. Null when the child has no monster yet.
 */
export function rewardStage(n: number) {
  const before = loadPet()
  if (!before) return null
  const crossed = Math.floor((before.stars + n) / PRESENT_EVERY) > Math.floor(before.stars / PRESENT_EVERY)
  const got = giveStars(n)
  const present = crossed ? givePresent() : null
  return { pet: loadPet() ?? got!.pet, grew: !!got?.grew, present, stars: n }
}

/** Remembers the size the child has now seen at home. */
export function markShown() {
  const pet = loadPet()
  if (!pet) return
  pet.shown = sizeOf(pet.stars)
  save(pet)
}

export function placePresent(id: string, at: { x: number; y: number }) {
  const pet = loadPet()
  if (!pet) return
  pet.placed[id] = { x: clamp(at.x, 0, 1), y: clamp(at.y, 0, 1) }
  pet.fresh = pet.fresh?.filter((f) => f !== id)
  save(pet)
}

export function renamePet(name: string) {
  const pet = loadPet()
  if (!pet) return
  pet.name = name.trim().slice(0, 16)
  save(pet)
}

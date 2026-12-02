import { clamp, type Rng } from '../../kit/random'

export const ROUNDS = 10

/**
 * Count range for a level. Level 1 uses small visible groups (1–4) so the player
 * can count; higher levels grow into estimation territory.
 */
export function countRange(level: number): [number, number] {
  const l = clamp(level, 1, 10)
  return [clamp(l, 1, 10), clamp(l * 2 + 2, 4, 25)]
}

/** How many answer choices to offer: 3 at level 1 (smaller set, easier to count), 4 otherwise. */
export function optionCount(level: number): number {
  return level <= 1 ? 3 : 4
}

/** How long the dots stay visible before hiding, in ms. Only used at level > 1. */
export const flashMs = (level: number) => clamp(2200 - level * 160, 700, 2200)

export interface Dot {
  x: number
  y: number
}

/** Non-overlapping dots, as percentages of the board. */
export function makeDots(rng: Rng, n: number): Dot[] {
  const dots: Dot[] = []
  let tries = 0
  while (dots.length < n && tries++ < 5000) {
    const d = { x: rng.int(8, 92), y: rng.int(8, 92) }
    if (dots.every((o) => Math.hypot(o.x - d.x, o.y - d.y) > 13)) dots.push(d)
  }
  return dots
}

/** Nearby answers including the right one. `count` controls how many (default 4). */
export function options(rng: Rng, n: number, count = 4) {
  // For 3-choice (level 1 count mode): compact triple of consecutive integers.
  if (count === 3) {
    const start = Math.max(1, n - 1)
    return [start, start + 1, start + 2]
  }
  // For 4-choice: nearby random answers.
  const set = new Set([n])
  while (set.size < count) set.add(Math.max(1, n + rng.pick([-3, -2, -1, 1, 2, 3])))
  return [...set].sort((a, b) => a - b)
}

export function pointsFor(guess: number, n: number) {
  const off = Math.abs(guess - n)
  return off === 0 ? 20 : off === 1 ? 5 : 0
}

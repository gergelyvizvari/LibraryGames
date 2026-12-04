import { defaultBookOrder } from './bookOrder'

export type BookSlot = string | null
export const PAGE_SIZE = 12

/**
 * Sanitizes saved slots: preserves null holes, validates game IDs, appends missing games.
 * - Keeps valid game IDs at their positions
 * - Replaces unknown/duplicate/invalid IDs with null
 * - Appends missing valid IDs after the last occupied slot
 * - Pads length to a multiple of PAGE_SIZE and at least 1 page
 * - Bounds massive arrays to validIds.length * PAGE_SIZE max
 */
export function sanitizeSlots(saved: unknown, validIds: string[]): BookSlot[] {
  const validSet = new Set(validIds)
  let slots: BookSlot[] = []
  const seen = new Set<string>()

  // Parse and validate saved array, preserving structure
  if (Array.isArray(saved)) {
    for (const item of saved) {
      // Keep valid IDs, replace unknown/duplicate/non-string with null
      if (typeof item === 'string' && validSet.has(item) && !seen.has(item)) {
        slots.push(item)
        seen.add(item)
      } else {
        slots.push(null)
      }
    }
  }

  // Append missing valid IDs after last occupied slot
  for (const id of validIds) {
    if (!seen.has(id)) {
      slots.push(id)
      seen.add(id)
    }
  }

  // Pad to multiple of PAGE_SIZE, minimum PAGE_SIZE
  const targetLen = Math.max(PAGE_SIZE, Math.ceil(slots.length / PAGE_SIZE) * PAGE_SIZE)
  while (slots.length < targetLen) {
    slots.push(null)
  }

  // Bound to reasonable max (now that we have final length with appended games)
  const maxLen = Math.max(validIds.length * PAGE_SIZE, PAGE_SIZE)
  if (slots.length > maxLen) {
    slots = slots.slice(0, maxLen)
  }

  return slots
}

/**
 * Moves a game ID to targetIndex. If target is null, inserts and shifts;
 * if occupied, inserts and shifts the range. Preserves all games and length.
 * Pure function - returns new array.
 */
export function moveSlot(
  slots: BookSlot[],
  id: string,
  targetIndex: number
): BookSlot[] {
  if (targetIndex < 0 || targetIndex >= slots.length) {
    return slots
  }

  // Find current position
  const currentIdx = slots.indexOf(id)
  if (currentIdx === -1) {
    return slots
  }

  if (currentIdx === targetIndex) {
    return slots
  }

  const result = [...slots]

  // If target is empty, just move
  if (result[targetIndex] === null) {
    result[currentIdx] = null
    result[targetIndex] = id
    return result
  }

  // Target is occupied: insert-shift the range
  // Determine shift direction and range
  if (targetIndex < currentIdx) {
    // Moving backwards: shift range [targetIndex, currentIdx) forward
    for (let i = currentIdx; i > targetIndex; i--) {
      result[i] = result[i - 1]
    }
    result[targetIndex] = id
  } else {
    // Moving forwards: shift range (currentIdx, targetIndex] backward
    for (let i = currentIdx; i < targetIndex; i++) {
      result[i] = result[i + 1]
    }
    result[targetIndex] = id
  }

  return result
}

const SLOTS_KEY = 'lg.book.layout.v2'
const LEGACY_ORDER_KEY = 'lg.book.order.v1'

/**
 * Loads book slots from localStorage, falls back to legacy order format.
 * Uses defaultBookOrder if data is missing or corrupt.
 * Tolerates blocked/unavailable storage gracefully.
 */
export function loadSlots(validIds: string[]): BookSlot[] {
  try {
    // Try new v2 format
    const raw = localStorage.getItem(SLOTS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.slots)) {
        return sanitizeSlots(parsed.slots, validIds)
      }
    }

    // Fall back to legacy v1 order format
    const legacyRaw = localStorage.getItem(LEGACY_ORDER_KEY)
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw)
      if (Array.isArray(parsed) && parsed.every((x: unknown) => typeof x === 'string')) {
        // Convert flat order to slots: seed20 at positions 0..n-1, then others
        const slots: BookSlot[] = parsed.map(id => (validIds.includes(id) ? id : null))
        return sanitizeSlots(slots, validIds)
      }
    }
  } catch {
    // Silently ignore parse/storage errors
  }

  // Default: use sanitized default order
  return sanitizeSlots(defaultBookOrder(validIds), validIds)
}

/**
 * Saves book slots to localStorage under v2 format.
 * Silently fails if storage is blocked/unavailable.
 * Does not overwrite v1 or other progress keys.
 */
export function saveSlots(slots: BookSlot[]): void {
  try {
    const data = { version: 2, slots }
    localStorage.setItem(SLOTS_KEY, JSON.stringify(data))
  } catch {
    // Storage blocked, quota exceeded, or unavailable: silently ignore
  }
}

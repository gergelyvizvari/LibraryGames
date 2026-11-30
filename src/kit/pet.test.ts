import { beforeEach, describe, expect, it } from 'vitest'
import { PRESENTS, adoptPet, givePresent, loadPet, markShown, nextGrowth, placePresent, rewardStage, sizeOf } from './pet'

describe('own monster', () => {
  beforeEach(() => localStorage.clear())

  it('only rewards a monster that was adopted', () => {
    expect(rewardStage(3)).toBeNull()
    adoptPet(2, '  Bogyó  ')
    expect(loadPet()).toMatchObject({ skin: 2, name: 'Bogyó', stars: 0, items: [] })
  })

  it('grows step by step and knows how far the next size is', () => {
    expect(sizeOf(0)).toBe(0)
    expect(sizeOf(5)).toBe(1)
    expect(sizeOf(500)).toBe(6)
    expect(nextGrowth(3)).toMatchObject({ left: 2, to: 5 })
    expect(nextGrowth(500)).toBeNull()
  })

  it('sends a present home every few stars, in order, until it has them all', () => {
    adoptPet(0, 'Pufi')
    expect(rewardStage(3)?.present).toBeNull()
    const r = rewardStage(2)
    expect(r?.present).toBe(PRESENTS[0])
    expect(r?.grew).toBe(true)
    expect(loadPet()?.fresh).toEqual([PRESENTS[0]])
    for (let i = 0; i < 40; i++) rewardStage(3)
    expect(loadPet()?.items).toEqual([...PRESENTS])
    expect(givePresent()).toBeNull()
  })

  it('unwraps a present when it is placed, and remembers the size seen', () => {
    adoptPet(0, 'Pufi')
    rewardStage(4)
    placePresent('rug', { x: 2, y: -1 })
    const pet = loadPet()!
    expect(pet.fresh).toEqual([])
    expect(pet.placed.rug).toEqual({ x: 1, y: 0 })
    markShown()
    expect(loadPet()?.shown).toBe(0)
  })
})

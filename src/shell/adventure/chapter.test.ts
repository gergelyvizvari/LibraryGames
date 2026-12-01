import { afterEach, describe, expect, it } from 'vitest'
import { games } from '../../games/registry'
import { CHAPTER_KEY, MISSIONS, clearJustLit, completeMission, finished, fresh, loadChapter, missionState, nextMission, parseChapter, peekJustLit, recordMission, saveChapter } from './chapter'
import { ART, FOCUS, fitForest } from './fit'

afterEach(() => {
  localStorage.clear()
  clearJustLit()
})

describe('the Lantern Festival chapter', () => {
  it('has six missions, each an existing scene game, in the approved order', () => {
    expect(MISSIONS.map((m) => m.game)).toEqual(['hedgehog-post', 'acorn-shop', 'rainbow-mix', 'bridge-builder', 'forest-feast', 'firefly-night'])
    MISSIONS.forEach((m) => expect(games.find((g) => g.meta.id === m.game)?.meta.scene, m.game).toBe(true))
  })

  it('starts with only the post office open', () => {
    const c = fresh()
    expect(nextMission(c)?.game).toBe('hedgehog-post')
    expect(MISSIONS.map((m) => missionState(c, m.game))).toEqual(['next', 'later', 'later', 'later', 'later', 'later'])
  })

  it('plays from the first mission to the finale, one leaf per mission', () => {
    let c = fresh()
    MISSIONS.forEach((m, i) => {
      expect(finished(c)).toBe(false)
      expect(nextMission(c)).toBe(m)
      c = completeMission(c, m.game)
      expect(c.done).toBe(i + 1)
    })
    expect(finished(c)).toBe(true)
    expect(nextMission(c)).toBeUndefined()
    expect(MISSIONS.every((m) => missionState(c, m.game) === 'done')).toBe(true)
  })

  it('never gives a second leaf for playing a finished mission again', () => {
    let c = completeMission(completeMission(fresh(), 'hedgehog-post'), 'acorn-shop')
    const again = completeMission(c, 'hedgehog-post')
    expect(again).toBe(c)
    expect(again.done).toBe(2)
    c = completeMission(c, 'acorn-shop')
    expect(c.done).toBe(2)
  })

  it('a later mission (opened by its link) does not skip ahead', () => {
    const c = completeMission(fresh(), 'firefly-night')
    expect(c.done).toBe(0)
    expect(completeMission(c, 'puppy-spots').done).toBe(0)
  })

  it('survives a reload, under its own versioned key', () => {
    recordMission('hedgehog-post')
    recordMission('acorn-shop')
    expect(JSON.parse(localStorage.getItem(CHAPTER_KEY)!)).toEqual({ v: 1, done: 2, finaleSeen: false })
    expect(loadChapter()).toEqual({ done: 2, finaleSeen: false })
  })

  it('leaving a game early changes nothing: only a finished stage is recorded', () => {
    // Leaving is simply never calling recordMission; the stored chapter is untouched.
    saveChapter({ done: 1, finaleSeen: false })
    expect(loadChapter().done).toBe(1)
    expect(peekJustLit()).toBeNull()
  })

  it('remembers which light to switch on when the child comes back, only for a new leaf', () => {
    recordMission('hedgehog-post')
    expect(peekJustLit()).toBe('hedgehog-post')
    clearJustLit()
    recordMission('hedgehog-post')
    expect(peekJustLit()).toBeNull()
  })

  it.each([
    ['nothing stored', null],
    ['broken JSON', '{nope'],
    ['another version', JSON.stringify({ v: 2, done: 3 })],
    ['not an object', '42'],
    ['null', 'null'],
  ])('starts fresh from %s', (_, raw) => {
    expect(parseChapter(raw)).toEqual(fresh())
  })

  it('repairs odd values instead of failing', () => {
    expect(parseChapter(JSON.stringify({ v: 1, done: 99, finaleSeen: true }))).toEqual({ done: 6, finaleSeen: true })
    expect(parseChapter(JSON.stringify({ v: 1, done: -3 }))).toEqual({ done: 0, finaleSeen: false })
    expect(parseChapter(JSON.stringify({ v: 1, done: 2.5 }))).toEqual({ done: 0, finaleSeen: false })
    expect(parseChapter(JSON.stringify({ v: 1, done: '4' }))).toEqual({ done: 0, finaleSeen: false })
    // The finale can only have been seen once every mission is done.
    expect(parseChapter(JSON.stringify({ v: 1, done: 3, finaleSeen: true }))).toEqual({ done: 3, finaleSeen: false })
  })

  it('keeps working when storage is blocked', () => {
    const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    expect(loadChapter(blocked)).toEqual(fresh())
    expect(() => saveChapter({ done: 1, finaleSeen: false }, blocked)).not.toThrow()
  })
})

describe('fitting the forest to the screen', () => {
  const inFocus = (w: number, h: number) => {
    const f = fitForest(w, h)
    const W = ART.w * f.s
    const H = ART.h * f.s
    return { f, left: f.x + FOCUS.x0 * W, right: f.x + FOCUS.x1 * W, top: f.y + FOCUS.y0 * H, bottom: f.y + FOCUS.y1 * H, W, H }
  }

  it.each([
    [1024, 768],
    [1180, 820],
    [1366, 1024],
    [1280, 720],
    [1920, 1080],
    [844, 390],
    [667, 375],
  ])('a lying %i×%i screen shows every landmark', (w, h) => {
    const r = inFocus(w, h)
    expect(r.f.upright).toBe(false)
    expect(r.f.scroll).toBe(false)
    expect(r.left).toBeGreaterThanOrEqual(-0.5)
    expect(r.right).toBeLessThanOrEqual(w + 0.5)
    expect(r.top).toBeGreaterThanOrEqual(-0.5)
    expect(r.bottom).toBeLessThanOrEqual(h + 0.5)
  })

  it('an iPad on its side is filled edge to edge by the 4:3 painting', () => {
    const r = inFocus(1024, 768)
    expect(r.f.x).toBeCloseTo(0)
    expect(r.f.y).toBeCloseTo(0)
    expect(r.W).toBeCloseTo(1024)
  })

  it.each([
    [390, 844],
    [768, 1024],
    [820, 1180],
  ])('an upright %i×%i screen shows the whole height and slides sideways', (w, h) => {
    const r = inFocus(w, h)
    expect(r.f.upright).toBe(true)
    expect(r.f.y).toBeGreaterThanOrEqual(64)
    expect(r.f.y + r.H).toBeLessThanOrEqual(h - 200)
    // Either the whole width fits, or the strip scrolls to reach every landmark.
    expect(r.f.scroll || r.right - r.left <= w).toBe(true)
  })
})

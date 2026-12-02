/** The forest painting's own size, in pixels. Pins and lights are placed in % of it. */
export const ART = { w: 1448, h: 1086 }

/** The part of the painting that must stay on screen: every landmark, its pin, and the fox. */
export const FOCUS = { x0: 0.07, x1: 0.95, y0: 0.03, y1: 0.86 }

export interface ForestFit {
  /** Scale of the painting (screen pixels per painting pixel). */
  s: number
  /** Where the painting's top-left corner sits on screen (or in the scrolling strip when `scroll`). */
  x: number
  y: number
  /** Upright screens show the painting tall enough to read and let it slide sideways. */
  scroll: boolean
  upright: boolean
}

/** Puts a painting of `size` on a screen of `screen`, its `centre` (0..1) in the middle, never showing a bare edge. */
function place(screen: number, size: number, centre: number) {
  if (size <= screen) return (screen - size) / 2
  return Math.min(0, Math.max(screen - size, screen / 2 - centre * size))
}

/**
 * Fits the forest to a screen of w × h. Lying screens (an iPad on its side) show the painting as large as they can
 * while every landmark stays in sight; the painting fills the screen when it can, and soft blurred edges fill in where
 * it cannot. Upright screens keep space for the top bar and the fox's note below; there the painting is drawn tall
 * enough for a finger and slides sideways when it is wider than the screen, so no landmark is ever out of reach.
 */
export function fitForest(w: number, h: number, { top = 64, bottom = 210 } = {}): ForestFit {
  const upright = h > w * 1.05
  const cover = Math.max(w / ART.w, h / ART.h)
  const fw = (FOCUS.x1 - FOCUS.x0) * ART.w
  const fh = (FOCUS.y1 - FOCUS.y0) * ART.h
  if (!upright) {
    const s = Math.min(cover, w / fw, h / fh)
    return {
      s,
      x: place(w, ART.w * s, (FOCUS.x0 + FOCUS.x1) / 2),
      y: place(h, ART.h * s, (FOCUS.y0 + FOCUS.y1) / 2),
      scroll: false,
      upright,
    }
  }
  const room = Math.max(160, h - top - bottom)
  const s = Math.max(w / fw, Math.min(cover, room / ART.h))
  const W = ART.w * s
  const H = ART.h * s
  return { s, x: W <= w ? (w - W) / 2 : 0, y: top + Math.max(0, (room - H) / 2), scroll: W > w + 1, upright }
}

export interface VisitFit {
  /** Painting width in screen pixels. */
  w: number
  /** Painting height in screen pixels. */
  h: number
  /** Left offset of the painting in screen pixels. */
  x: number
  /** Top offset of the painting in screen pixels. */
  y: number
}

/** How far down the painting its lowest activity marker reaches (in parts of its height, marker disc included). */
const LOWEST_MARKER = 0.79

/**
 * Fits a 4:3 location painting inside the available screen space below the top bar. The bottom bar (`bottomBar`
 * pixels) may cover the painting's lower edge, but never an activity marker: the painting shrinks when it would.
 */
export function fitVisit(sw: number, sh: number, topBar = 70, bottomBar = 0): VisitFit {
  const aw = sw
  const ah = Math.max(100, Math.min(sh - topBar, bottomBar > 0 ? (sh - bottomBar - topBar) / LOWEST_MARKER : Infinity))
  const ratio = ART.w / ART.h
  let pw: number, ph: number
  if (aw / ah > ratio) {
    ph = ah; pw = ph * ratio
  } else {
    pw = aw; ph = pw / ratio
  }
  return { w: pw, h: ph, x: (sw - pw) / 2, y: topBar }
}

// --- Valley fit ---

/**
 * Total height of the Explorer Valley header:
 *   controls row (70px) + region strip (52px) + station nav (64px) = 186px.
 * All three rows are absolutely positioned; the painting begins below this.
 */
export const VALLEY_HEADER = 186

export interface ValleyFit {
  s: number
  /** Left offset of the painting inside the scroll/view container (px). */
  x: number
  /** Top offset of the painting inside the scroll/view container (px). */
  y: number
  /** True when the painting is wider than the screen (upright phone, horizontal pan). */
  scroll: boolean
  upright: boolean
}

/**
 * Fits the Explorer Valley painting (same 1448×1086 canvas) for the region view.
 * The view container occupies `screen.h − VALLEY_HEADER − panelH − 8` pixels.
 *
 * Desktop/landscape: contain the full painting, centred both axes.
 * Upright phone: scale to fill available height exactly and pan sideways.
 */
export function fitValley(w: number, h: number, panelH: number): ValleyFit {
  const availH = Math.max(60, h - VALLEY_HEADER - panelH - 8)
  const upright = h > w * 1.05

  if (!upright) {
    // Landscape / desktop: contain within available area
    const s = Math.min(w / ART.w, availH / ART.h)
    const W = ART.w * s
    const H = ART.h * s
    return {
      s,
      x: Math.max(0, (w - W) / 2),
      y: Math.max(0, (availH - H) / 2),
      scroll: false,
      upright,
    }
  }

  // Upright phone: fill available height; pan horizontally if wider than screen
  const s = availH / ART.h
  const W = ART.w * s
  return {
    s,
    x: W < w ? (w - W) / 2 : 0,
    y: 0,
    scroll: W > w + 1,
    upright,
  }
}

/**
 * Upright phones: the painting takes the full height between the top bar and the bottom bar (never shorter than 60%
 * of the screen width's 4:3 height, so it stays readable before the bar is measured) and is as wide as that height
 * asks. When it is wider than the screen it slides sideways; when narrower (a very tall bar) it is centred.
 */
export function fitVisitUpright(sw: number, sh: number, topBar = 70, bottomBar = 0): VisitFit {
  const ratio = ART.w / ART.h
  const room = sh - topBar - bottomBar
  const h = Math.max(sw / ratio, room)
  const w = h * ratio
  return { w, h, x: w < sw ? (sw - w) / 2 : 0, y: topBar }
}

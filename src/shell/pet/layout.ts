import { clamp } from '../../kit/random'

/** Room kept free at the top for the back button and the name plate, and at the bottom for the tray. */
export const TOP = 92
export const TRAY = 104

/**
 * Where things go in a room of `w` × `h` CSS pixels. `u` is the drawing scale; furniture and the monster are placed
 * by fractions of their zone, so a room keeps its arrangement on every screen. A wide window gets a cosy middle band
 * to furnish instead of the whole width.
 */
export function roomLayout(w: number, h: number) {
  const wide = w > h * 1.2
  const u = clamp(wide ? Math.min(w / 700, h / 560) : Math.min(w / 400, h / 700), 0.7, 1.6)
  const floorY = Math.round(h * (wide ? 0.6 : 0.55))
  const wainscot = (wide ? 70 : 64) * u
  const band = Math.min(w - 32, (wide ? 760 : 600) * u)
  const x0 = (w - band) / 2
  const x1 = x0 + band
  const win = { w: 104 * u, h: 132 * u, x: 0, y: 0 }
  win.x = wide ? x0 + band * 0.18 - win.w / 2 : Math.max(46 * u, x0 + 30 * u)
  win.y = Math.max(TOP + 26 * u, floorY - wainscot - win.h - 30 * u)
  return {
    w,
    h,
    u,
    wide,
    floorY,
    wainscot,
    win,
    /** How big furniture is drawn (before depth). */
    fk: u * (wide ? 0.8 : 0.68),
    wall: { x0, x1, y0: TOP, y1: floorY - wainscot - 8 * u },
    floor: { x0, x1, y0: floorY + 8 * u, y1: h - TRAY - 6 },
  }
}

export type RoomLayout = ReturnType<typeof roomLayout>

/** Things further back look a little smaller. */
export const depth = (fy: number) => 0.84 + 0.22 * fy

type Zone = 'floor' | 'wall' | 'flat'

/**
 * Screen spot for a thing of size `iw` × `ih` (already scaled) at fractions `at` of its zone: the middle for wall
 * things and the rug, the bottom middle (feet) for floor things.
 */
export function place(l: RoomLayout, zone: Zone, at: { x: number; y: number }, iw: number, ih: number) {
  const z = zone === 'wall' ? l.wall : l.floor
  const x = z.x0 + iw / 2 + at.x * Math.max(0, z.x1 - z.x0 - iw)
  const y = zone === 'wall' ? z.y0 + ih / 2 + at.y * Math.max(0, z.y1 - z.y0 - ih) : z.y0 + at.y * (z.y1 - z.y0)
  return { x, y }
}

/** The opposite of `place`: fractions for a screen spot. */
export function unplace(l: RoomLayout, zone: Zone, p: { x: number; y: number }, iw: number, ih: number) {
  const z = zone === 'wall' ? l.wall : l.floor
  const fx = (p.x - z.x0 - iw / 2) / Math.max(1, z.x1 - z.x0 - iw)
  const fy = zone === 'wall' ? (p.y - z.y0 - ih / 2) / Math.max(1, z.y1 - z.y0 - ih) : (p.y - z.y0) / Math.max(1, z.y1 - z.y0)
  return { x: clamp(fx, 0, 1), y: clamp(fy, 0, 1) }
}

import { AnimalArt, ObjectArt } from '../../kit/art/matching-v1/MatchingArt'
import pad from './art/pad.webp'
import type { Pic } from './logic'

// The frog's pond: two big painted lily pads floating on the painted water, the pictures lying on them.

/** One picture drawn to fill its box: a painted animal or object clipped from the matching atlas. */
export function PicArt({ pic }: { pic: Pic }) {
  if (pic.kind === 'thing') return <ObjectArt id={pic.id} className="lp-art" />
  return <AnimalArt id={pic.id} className="lp-art" />
}

/** A painted lily pad, its notch turned towards `notch` degrees; the second pad is a little lighter. */
export function PadArt({ notch, light }: { notch: number; light: boolean }) {
  return <img className="lp-pad-art" src={pad} alt="" draggable={false} style={{ rotate: `${notch}deg`, filter: `${light ? 'brightness(1.08) saturate(0.92) hue-rotate(-8deg) ' : ''}drop-shadow(4px 8px 4px rgba(10, 80, 90, 0.35))` }} />
}

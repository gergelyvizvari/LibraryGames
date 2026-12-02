import { AnimalArt, ObjectArt } from '../../kit/art/matching-v1/MatchingArt'
import type { Shape } from './logic'

// The shadow theatre in the woods: a sheet hung between two posts, lit warm from the front.

/** One shape drawn to fill its box: a painted animal or object clipped from the matching atlas. */
export function ShapeArt({ shape }: { shape: Shape }) {
  if (shape.kind === 'thing') return <ObjectArt id={shape.id} className="sm-art" />
  return <AnimalArt id={shape.id} className="sm-art" />
}

/** viewBox 0 0 360 250: the sheet spans about x 40 to 320 and y 34 to 214. */

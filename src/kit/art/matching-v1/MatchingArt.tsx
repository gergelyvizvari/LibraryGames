import type { CritterKind } from '../../critters'
import type { ThingId } from '../../things'
import animalsAtlas from './animals.webp'
import objectsAtlas from './objects.webp'

// Painted sprite atlases for shadow-match and lily-pads.
// Atlas clipping uses a nested SVG viewBox over the full image — no filesystem crop needed.
// brightness(0) on the wrapper (.sm-dark) produces an accurate alpha silhouette of the painted shape.

/** Cell positions in the animals atlas (4 columns × 2 rows). */
export const CRITTER_CELLS: Record<CritterKind, [col: number, row: number]> = {
  owl:      [0, 0],
  bunny:    [1, 0],
  bear:     [2, 0],
  hedgehog: [3, 0],
  squirrel: [0, 1],
  mouse:    [1, 1],
  fox:      [2, 1],
}

/** Cell positions in the objects atlas (4 columns × 4 rows), row order per brief. */
export const THING_CELLS: Record<ThingId, [col: number, row: number]> = {
  apple:    [0, 0], cookie:   [1, 0], ladybird: [2, 0], berries:  [3, 0],
  flower:   [0, 1], balloon:  [1, 1], star:     [2, 1], pine:     [3, 1],
  leaf:     [0, 2], drop:     [1, 2], acorn:    [2, 2], mushroom: [3, 2],
  moon:     [0, 3], fish:     [1, 3], heart:    [2, 3], snowball: [3, 3],
}

/** Clips one cell from a sprite atlas using a nested SVG viewBox over the full image. */
function AtlasCell({ href, col, row, cols, rows, className, topInset = 0 }: {
  href: string; col: number; row: number; cols: number; rows: number; className?: string; topInset?: number
}) {
  const y = row * 100 + topInset
  const height = 100 - topInset
  return (
    <svg
      className={className}
      viewBox={`${col * 100} ${y} 100 ${height}`}
      style={{ overflow: 'hidden' }}
      aria-hidden
      focusable="false"
    >
      <image
        href={href}
        x="0"
        y="0"
        width={cols * 100}
        height={rows * 100}
        preserveAspectRatio="none"
      />
    </svg>
  )
}

/** One painted forest animal clipped from the animals atlas. */
export function AnimalArt({ id, className }: { id: CritterKind; className?: string }) {
  const [col, row] = CRITTER_CELLS[id]
  return <AtlasCell href={animalsAtlas} col={col} row={row} cols={4} rows={2} className={className} />
}

/** One painted object clipped from the objects atlas. */
export function ObjectArt({ id, className }: { id: ThingId; className?: string }) {
  const [col, row] = THING_CELLS[id]
  const topInset = id === 'mushroom' ? 3 : 0
  return <AtlasCell href={objectsAtlas} col={col} row={row} cols={4} rows={4} className={className} topInset={topInset} />
}

import { paintedSticker } from '../../kit/stickers'
import type { GameDef } from '../../kit/types'
import { icon } from './icon'
import strings from './strings'

/**
 * Acorn Shop redrawn in the drawn, moving style of Feed the Monster (live): a squirrel built from parts, coins to drag
 * or tap, the lines spoken. Not listed yet; it is opened by its link, #/play/acorn-shop-live.
 */
const game: GameDef = {
  meta: { id: 'acorn-shop-live', skill: 'maths', icon, color: '#f2c14e', added: '2026-11-30', scene: true, preview: true },
  strings,
  stickers: [
    { name: 'sticker.squirrel', art: paintedSticker('🐿️') },
    { name: 'sticker.acorn', art: paintedSticker('🌰') },
    { name: 'sticker.honey', art: paintedSticker('🍯') },
    { name: 'sticker.apple', art: paintedSticker('🍎') },
    { name: 'sticker.jam', art: paintedSticker('🍓') },
  ],
  album: paintedSticker('🛒'),
  load: () => import('./Game'),
}

export default game

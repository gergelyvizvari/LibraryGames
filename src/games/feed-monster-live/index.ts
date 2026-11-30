import { paintedSticker } from '../../kit/stickers'
import type { GameDef } from '../../kit/types'
import { icon } from './icon'
import strings from './strings'

/**
 * A preview of Feed the Monster with a drawn monster that moves: the test of the drawn, animated direction
 * (2026-11-30). Not listed anywhere; it is opened by its link, #/play/feed-monster-live.
 */
const game: GameDef = {
  meta: { id: 'feed-monster-live', skill: 'maths', icon, color: '#6c5ce7', added: '2026-11-30', scene: true, preview: true },
  strings,
  stickers: [
    { name: 'sticker.purple', art: paintedSticker('💜') },
    { name: 'sticker.cookie', art: paintedSticker('🍪') },
    { name: 'sticker.green', art: paintedSticker('🧁') },
    { name: 'sticker.blue', art: paintedSticker('🥛') },
    { name: 'sticker.teal', art: paintedSticker('🍩') },
  ],
  album: paintedSticker('🍰'),
  load: () => import('./Game'),
}

export default game

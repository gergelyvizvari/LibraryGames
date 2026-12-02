import { Suspense, useMemo, useState, type ReactNode } from 'react'
import { makeGameT, useLocale, useT } from '../i18n'
import { touchOnly } from './device'
import { ErrorBoundary } from './ErrorBoundary'
import { FavButton } from './FavButton'
import { useTimeouts } from './hooks'
import { Icon } from './icon'
import { OopsCard, gameComponent } from './lazyGame'
import { awardSticker, gameProgress, isFavourite, loadProgress, recordRound, stickerCount, stickerLevel, toggleFavourite } from './progress'
import { randomSeed } from './random'
import { Stamp, StickerGrid } from './StickerGrid'
import { sound } from './sound'
import { gameColorVars } from './theme'
import type { GameDef, RoundResult } from './types'
import { LanternGlyph } from './lantern'

/**
 * The frame of a scene game: only a back button over the game's own full-screen scene, and a quiet ending
 * when a stage is finished (a sticker for the album, then on to the next stage or back to the map).
 */
export function SceneFrame({
  game,
  seed,
  daily = false,
  onHome,
  onDone,
  quest = false,
  expedition = false,
}: {
  game: GameDef
  seed?: number
  daily?: boolean
  onHome: () => void
  onDone?: () => void
  quest?: boolean
  expedition?: boolean
}) {
  const locale = useLocale()
  const t = useT()
  const gt = useMemo(() => makeGameT(game.strings, locale), [game, locale])
  const id = game.meta.id
  const [stage, setStage] = useState(() => {
    const p = gameProgress(loadProgress(), id)
    return { n: p.plays + 1, level: p.level, seed: seed ?? randomSeed() }
  })
  /** Set when the stage is finished: the index of the sticker just won, or null when the album is already full. */
  const [end, setEnd] = useState<{ sticker: number | null } | null>(null)
  const later = useTimeouts()
  const [fav, setFav] = useState(() => isFavourite(loadProgress(), id))
  /** The popup with all of the game's stickers, opened from the ending card. */
  const [album, setAlbum] = useState(false)
  // A typing game opened on a phone (from a shared link, say) first explains that it needs a keyboard.
  const [noKeys, setNoKeys] = useState(() => !!game.meta.keyboard && touchOnly())

  const finish = (r: RoundResult) => {
    recordRound(id, game.meta.skill, r, new Date(), daily)
    onDone?.()
    const sticker = game.stickers?.length ? awardSticker(id, game.stickers.length, stage.level) : null
    // A moment to look at the finished scene before the card arrives.
    later(() => {
      sound.win()
      setEnd({ sticker })
    }, 900)
  }

  const next = () => {
    sound.tap()
    const p = gameProgress(loadProgress(), id)
    setEnd(null)
    setAlbum(false)
    setStage({ n: p.plays + 1, level: p.level, seed: randomSeed() })
  }

  const Component = gameComponent(game)
  const won = end && end.sticker !== null ? game.stickers?.[end.sticker] : undefined
  const stickers = game.stickers?.length ? game.stickers : undefined
  const have = end ? stickerCount(loadProgress(), id) : 0
  const back = quest ? t('adventure.backToForest') : expedition ? t('explore.backToValley') : t('scene.back')
  return (
    <div className="scene-frame" style={gameColorVars(game.meta.color)}>
      {noKeys ? (
        <KeyboardCard onAnyway={() => setNoKeys(false)} onHome={onHome} />
      ) : (
        <ErrorBoundary key={stage.seed} fallback={<OopsCard onAgain={next} onHome={onHome} />}>
          <Suspense fallback={<div className="game-loading">{t('loading')}</div>}>
            <Component level={stage.level} seed={stage.seed} t={gt} onFinish={finish} />
          </Suspense>
        </ErrorBoundary>
      )}
      <button className="scene-back" onClick={onHome} aria-label={back} title={back}>
        <svg viewBox="0 0 24 24" aria-hidden focusable="false">
          <path d="M15 5 L8 12 L15 19" />
        </svg>
      </button>
      <FavButton on={fav} className="scene-fav" onToggle={() => setFav(isFavourite(toggleFavourite(id), id))} />
      {end && (
        <div className="scene-end" role="dialog" aria-label={t('scene.done')}>
          {/* With stickers the card is a button: it shows every sticker of the game. */}
          <EndCard onOpen={stickers ? () => (sound.tap(), setAlbum(true)) : undefined}>
            {won && end?.sticker != null ? (
              <span className="scene-end-stamp">
                <Stamp sticker={won} index={end.sticker} last={end.sticker === stickers!.length - 1} />
              </span>
            ) : (
              <span className="scene-end-sticker">
                <Icon icon={game.meta.icon} />
              </span>
            )}
            <span className="scene-end-text">
              <span className="scene-end-kicker">{won ? t('scene.newSticker') : gt('title')}</span>
              <span className="scene-end-name">{won ? gt(won.name) : t('scene.done')}</span>
              {stickers ? (
                <span className="scene-end-more">
                  {!won && have < stickers.length && <span className="scene-end-next">{t('stickers.nextAt', { level: stickerLevel(have, stickers.length) })}</span>}
                  ★ {t('stickers.count', { n: have, total: stickers.length })} <span aria-hidden>›</span>
                </span>
              ) : (
                won && <span className="scene-end-kicker">{t('scene.done')}</span>
              )}
            </span>
          </EndCard>
          {quest ? (
            // From the adventure, the way back to the forest comes first: that is where the new light is.
            <div className="scene-end-actions">
              <button className="scene-btn scene-btn-forest" onClick={onHome} autoFocus>
                <LanternGlyph /> {back}
              </button>
              <button className="scene-link" onClick={next}>
                {t('adventure.playAgain')}
              </button>
            </div>
          ) : (
            <div className="scene-end-actions">
              <button className="scene-btn" onClick={next} autoFocus>
                {t('scene.next', { n: stage.n + 1 })}
              </button>
              <button className="scene-link" onClick={onHome}>
                {t('scene.back')}
              </button>
            </div>
          )}
        </div>
      )}
      {album && stickers && (
        <div className="scene-album" role="dialog" aria-modal="true" aria-label={t('stickers.ofGame', { title: gt('title') })} onClick={() => setAlbum(false)}>
          <div className="scene-album-card album-page" onClick={(e) => e.stopPropagation()}>
            <h2 className="album-head">
              <Icon icon={game.meta.icon} className="frame-icon" />
              <span className="album-title">{gt('title')}</span>
              <button className="scene-album-close" onClick={() => (sound.tap(), setAlbum(false))} aria-label={t('map.close')} autoFocus>
                ✕
              </button>
            </h2>
            <p className="scene-album-count">{t('stickers.count', { n: have, total: stickers.length })}</p>
            <StickerGrid stickers={stickers} have={have} gt={gt} fresh={end?.sticker} scene={game.album} />
          </div>
        </div>
      )}
    </div>
  )
}

function EndCard({ onOpen, children }: { onOpen?: () => void; children: ReactNode }) {
  return onOpen ? (
    <button className="scene-end-card scene-end-open" onClick={onOpen}>
      {children}
    </button>
  ) : (
    <div className="scene-end-card">{children}</div>
  )
}

/** Shown instead of a typing game on a phone or tablet: most have no keyboard, but one can be plugged in. */
function KeyboardCard({ onAnyway, onHome }: { onAnyway: () => void; onHome: () => void }) {
  const t = useT()
  return (
    <div className="card oops scene-keys" role="alert">
      <div className="oops-face" aria-hidden>
        ⌨️
      </div>
      <h1>{t('keys.title')}</h1>
      <p className="muted">{t('keys.hint')}</p>
      <div className="row">
        <button className="big-btn" onClick={onHome} autoFocus>
          {t('scene.back')}
        </button>
        <button className="ghost-btn" onClick={onAnyway}>
          {t('keys.anyway')}
        </button>
      </div>
    </div>
  )
}

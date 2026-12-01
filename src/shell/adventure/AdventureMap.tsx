import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { gameById } from '../../games/registry'
import { makeGameT, useLocale, useT, type AppKey, type Locale } from '../../i18n'
import { sound } from '../../kit/sound'
import { speak, stopSpeaking } from '../../kit/voice'
import { Tools } from '../Tools'
import forest from './art/lantern-forest.webp'
import { MISSIONS, clearJustLit, finished, loadChapter, missionState, nextMission, peekJustLit, saveChapter, type Mission } from './chapter'
import { ART, fitForest } from './fit'
import { Leaf, Pictogram } from './pictograms'
import { ForestLights } from './ForestLights'

/** Height kept for the top bar and, on upright screens, for the fox's note under the painting. */
const TOP = 70
const NOTE = 230

function useScreen() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight })
  const [size, setSize] = useState(read)
  useEffect(() => {
    const on = () => setSize(read())
    window.addEventListener('resize', on)
    window.visualViewport?.addEventListener('resize', on)
    return () => {
      window.removeEventListener('resize', on)
      window.visualViewport?.removeEventListener('resize', on)
    }
  }, [])
  return size
}

const storyKey = (m: Mission) => `adventure.s.${m.game}` as AppKey
const lineKey = (m: Mission) => `adventure.m.${m.game}` as AppKey

/**
 * Chapter 1, the Lantern Festival: the painted forest with the fox, and a warm pin over each friend who needs help.
 * Only the next mission's pin shines; finished ones keep a soft golden glow and can be played again; later ones stay
 * hidden until their turn. Every finished mission lights something up in the forest, until the lanterns rise.
 */
export function AdventureMap({
  onPlay,
  onBook,
  onLocale,
}: {
  onPlay: (game: string) => void
  onBook: () => void
  onLocale: (locale: Locale) => void
}) {
  const t = useT()
  const locale = useLocale()
  const [chapter, setChapter] = useState(loadChapter)
  // The light of a mission finished just now comes on with a little shimmer, once.
  const [lit] = useState(peekJustLit)
  useEffect(() => clearJustLit(), [])
  const all = finished(chapter)
  const [finale, setFinale] = useState(() => all && !chapter.finaleSeen)
  const next = nextMission(chapter)
  const screen = useScreen()
  const fit = fitForest(screen.w, screen.h, { top: TOP, bottom: NOTE })
  const W = ART.w * fit.s
  const H = ART.h * fit.s
  const view = useRef<HTMLDivElement>(null)

  // An upright screen slides the painting so the waiting landmark (or the fox) is in the middle.
  useLayoutEffect(() => {
    const el = view.current
    if (!el || !fit.scroll) return
    const x = (next ? next.x : 44) / 100
    el.scrollLeft = Math.max(0, x * W - screen.w / 2)
    // Only when the screen or the next mission changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit.scroll, W, screen.w, next?.game])

  useEffect(() => () => stopSpeaking(), [])

  const line = all ? t('adventure.thanks') : chapter.done === 0 ? t('adventure.intro') : next ? t(lineKey(next)) : ''
  const listen = () => {
    sound.tap()
    stopSpeaking()
    speak(line, locale, true)
  }
  const go = (m: Mission) => {
    sound.tap()
    stopSpeaking()
    onPlay(m.game)
  }
  const closeFinale = () => {
    sound.tap()
    const seen = { ...chapter, finaleSeen: true }
    saveChapter(seen)
    setChapter(seen)
    setFinale(false)
  }
  useEffect(() => {
    if (finale) sound.win()
  }, [finale])

  const pin = Math.round(Math.max(52, Math.min(82, W * 0.06)))
  const worldStyle: CSSProperties = { width: W, height: H, left: fit.scroll ? 0 : fit.x, top: fit.y, '--pin': `${pin}px` } as CSSProperties
  const edges = [fit.y > 0.5 && 'adv-fade-top', fit.y + H < screen.h - 0.5 && 'adv-fade-bottom', !fit.scroll && fit.x > 0.5 && 'adv-fade-left', !fit.scroll && fit.x + W < screen.w - 0.5 && 'adv-fade-right'].filter(Boolean)

  return (
    <div className={`adv ${fit.upright ? 'adv-tall' : 'adv-wide'}${all ? ' adv-all' : ''}`}>
      <img className="adv-backdrop" src={forest} alt="" draggable={false} />
      <div className={`adv-view${fit.scroll ? ' adv-scroll' : ''}`} ref={view}>
        <div className={`adv-world ${edges.join(' ')}`} style={worldStyle}>
          <img className="adv-art" src={forest} alt="" draggable={false} />
          <ForestLights done={chapter.done} lit={lit} next={finale ? undefined : next} />
          <button className="adv-fox" style={{ left: '35%', top: '52%', width: '17%', height: '31%' }} onClick={listen} aria-label={t('adventure.foxSays', { line })} />
          {MISSIONS.map((m, i) => {
            const state = missionState(chapter, m.game)
            if (state === 'later') return null
            const game = gameById(m.game)
            const title = game ? makeGameT(game.strings, locale)('title') : m.game
            const label = `${i + 1}. ${t(storyKey(m))} (${title})${state === 'done' ? `, ${t('adventure.doneMark')}` : ''}`
            return (
              <button
                key={m.game}
                className={`adv-pin adv-pin-${state}${m.left ? ' adv-pin-left' : ''}${lit === m.game ? ' adv-pin-lit' : ''}`}
                style={{ left: `${m.x}%`, top: `${m.y}%` }}
                onClick={() => go(m)}
                aria-label={label}
                title={label}
              >
                <span className="adv-pin-disc">
                  <Pictogram kind={m.reward} />
                  {state === 'done' && (
                    <span className="adv-pin-check" aria-hidden>
                      <svg viewBox="0 0 24 24">
                        <path d="M6 12.5l4 4 8-9" />
                      </svg>
                    </span>
                  )}
                </span>
                <span className="adv-pin-tail" aria-hidden />
              </button>
            )
          })}
        </div>
      </div>

      <div className="adv-top">
        <button className="adv-book wm-tool" onClick={() => (sound.tap(), onBook())} aria-label={t('adventure.backToBook')} title={t('adventure.backToBook')}>
          <svg viewBox="0 0 24 24" aria-hidden focusable="false">
            <path d="M15 5 L8 12 L15 19" />
          </svg>
        </button>
        <div className="adv-leaves" role="img" aria-label={t('adventure.leaves', { n: chapter.done, total: MISSIONS.length })}>
          {MISSIONS.map((m, i) => (
            <Leaf key={m.game} on={i < chapter.done} fresh={lit === m.game} />
          ))}
        </div>
        <Tools onLocale={onLocale} />
      </div>

      {!finale && (
        <div className="adv-note" role="status">
          <h1 className="adv-title">{t('adventure.title')}</h1>
          <p className="adv-line">{line}</p>
          <div className="adv-note-actions">
            <button className="adv-listen" onClick={listen} aria-label={t('adventure.listen')} title={t('adventure.listen')}>
              <svg viewBox="0 0 24 24" aria-hidden focusable="false">
                <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                <path className="adv-wave" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" />
              </svg>
            </button>
            {next && (
              <button className="adv-go" onClick={() => go(next)}>
                <span className="adv-go-disc" aria-hidden>
                  <Pictogram kind={next.reward} />
                </span>
                {t('adventure.go')}
              </button>
            )}
          </div>
        </div>
      )}

      {finale && (
        <div className="adv-finale" role="dialog" aria-modal="true" aria-labelledby="adv-finale-title">
          <div className="adv-finale-card">
            <div className="adv-finale-leaves" aria-hidden>
              {MISSIONS.map((m) => (
                <Leaf key={m.game} on />
              ))}
            </div>
            <h2 id="adv-finale-title">{t('adventure.finaleTitle')}</h2>
            <p>{t('adventure.finaleText')}</p>
            <div className="adv-finale-actions">
              <button className="adv-go" onClick={closeFinale} autoFocus>
                <span className="adv-go-disc" aria-hidden>
                  <Pictogram kind="lanterns" />
                </span>
                {t('adventure.lookAround')}
              </button>
              <button className="scene-link adv-finale-book" onClick={() => (closeFinale(), onBook())}>
                {t('adventure.backToBook')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

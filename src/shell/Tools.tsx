import { useEffect, useRef, useState } from 'react'
import { nextLocale, useLocale, useT, type Locale } from '../i18n'
import { ShareButton } from '../kit/ShareButton'
import { shareUrl } from '../kit/share'
import { sound } from '../kit/sound'
import { SUPPORT_URL } from './contact'
import { SoundIcon } from './SoundIcon'
import { TeaCup } from './TeaCup'
import { LauncherToolGlyph } from './LauncherToolGlyph'

/**
 * The grown-ups' buttons of the map and the games list: language, sound, share and support.
 * Always in sight: on a phone they get smaller so the map keeps everything in one row.
 * On compact mode (width<=600 or height<=500): language and sound stay visible, share/support go into More.
 * When appearance='glass' (launcher): all actions inline, no More menu.
 */
export function Tools({ onLocale, compact, onArrange, arranging, onDone, appearance }: { onLocale: (locale: Locale) => void; compact?: boolean; onArrange?: () => void; arranging?: boolean; onDone?: () => void; appearance?: 'glass' }) {
  const t = useT()
  const locale = useLocale()
  const [muted, setMuted] = useState(sound.isMuted())
  const [moreOpen, setMoreOpen] = useState(false)
  const moreRef = useRef<HTMLDivElement>(null)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const language = t('language', { name: t(`lang.${locale}`) })

  useEffect(() => {
    if (!moreOpen) return
    const onPointer = (e: PointerEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false)
        moreButtonRef.current?.focus()
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false)
        moreButtonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [moreOpen])

  if (appearance === 'glass') {
    return (
      <div className="wm-tools wm-tools-glass">
        <button className="wm-tool wm-tool-glass" aria-label={language} title={language} onClick={() => onLocale(nextLocale(locale))}>
          <span className="wm-tool-lang">{locale.toUpperCase()}</span>
        </button>
        <button
          className="wm-tool wm-tool-glass"
          aria-label={t('sound')}
          aria-pressed={!muted}
          title={t('sound')}
          onClick={() => {
            sound.setMuted(!muted)
            setMuted(!muted)
          }}
        >
          <LauncherToolGlyph kind={muted ? 'muted' : 'sound'} />
        </button>
        <ShareButton hint={t('share.page')} data={() => ({ title: t('appName'), text: t('share.pageText'), url: shareUrl('', locale) })} glyph={<LauncherToolGlyph kind="share" />} />
        <a className="wm-tool wm-tool-glass" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" title={t('supportHint')} aria-label={t('supportHint')}>
          <LauncherToolGlyph kind="support" />
        </a>
        {(onArrange || onDone) && (
          <button
            className="wm-tool wm-tool-glass wm-tool-arrange"
            onClick={() => { if (arranging && onDone) { onDone() } else if (onArrange) { onArrange() } }}
            aria-label={arranging ? t('book.done') : t('book.arrange')}
            title={arranging ? t('book.done') : t('book.arrange')}
          >
            {arranging ? '✓' : '⇅'}
          </button>
        )}
      </div>
    )
  }

  if (compact) {
    return (
      <div className="wm-tools wm-tools-compact">
        <button className="wm-tool" aria-label={language} title={language} onClick={() => onLocale(nextLocale(locale))}>
          <span className="wm-tool-lang">{locale.toUpperCase()}</span>
        </button>
        <button
          className="wm-tool"
          aria-label={t('sound')}
          aria-pressed={!muted}
          title={t('sound')}
          onClick={() => {
            sound.setMuted(!muted)
            setMuted(!muted)
          }}
        >
          <SoundIcon muted={muted} />
        </button>
        <div className="wm-tools-more" ref={moreRef}>
          <button
            ref={moreButtonRef}
            className="wm-tool"
            aria-label={t('tools.more')}
            title={t('tools.more')}
            aria-expanded={moreOpen}
            aria-controls="wm-tools-more-menu"
            onClick={() => setMoreOpen(!moreOpen)}
          >
            ⋮
          </button>
          {moreOpen && (
            <div
              id="wm-tools-more-menu"
              className="wm-tools-more-menu"
              role="menu"
            >
              {(onArrange || onDone) && (
                <button
                  className="wm-tool wm-tool-arrange"
                  onClick={() => { if (arranging && onDone) { onDone() } else if (onArrange) { onArrange() } }}
                  role="menuitem"
                  aria-label={arranging ? t('book.done') : t('book.arrange')}
                  title={arranging ? t('book.done') : t('book.arrange')}
                >
                  {arranging ? '✓' : '⇅'}
                </button>
              )}
              <ShareButton hint={t('share.page')} data={() => ({ title: t('appName'), text: t('share.pageText'), url: shareUrl('', locale) })} />
              <a
                className="wm-tool"
                href={SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                title={t('supportHint')}
                aria-label={t('supportHint')}
                role="menuitem"
              >
                <TeaCup />
              </a>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="wm-tools">
      <button className="wm-tool" aria-label={language} title={language} onClick={() => onLocale(nextLocale(locale))}>
        <span className="wm-tool-lang">{locale.toUpperCase()}</span>
      </button>
      <button
        className="wm-tool"
        aria-label={t('sound')}
        aria-pressed={!muted}
        title={t('sound')}
        onClick={() => {
          sound.setMuted(!muted)
          setMuted(!muted)
        }}
      >
        <SoundIcon muted={muted} />
      </button>
      <ShareButton hint={t('share.page')} data={() => ({ title: t('appName'), text: t('share.pageText'), url: shareUrl('', locale) })} />
      <a className="wm-tool" href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" title={t('supportHint')} aria-label={t('supportHint')}>
        <TeaCup />
      </a>
    </div>
  )
}

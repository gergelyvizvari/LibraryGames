import { sound } from './sound'
import { VOICE_CLIPS, VOICE_LIKE } from './voiceClips'

/**
 * The monster's voice. Lines that were recorded (see voiceClips.ts) play from their files; any other line falls
 * back to the browser's own speech, a little higher and slower than usual. Silent when sound is off.
 *
 * A line that has started is always said to the end. A new line said meanwhile waits its turn; if several pile up,
 * only the newest is kept, so the monster never lags behind the game.
 */
let clip: HTMLAudioElement | null = null
/** The line being said right now (a clip playing or the browser speaking). */
let current: string | null = null
/** The one line waiting for the current one to finish. */
let next: { text: string; locale: string } | null = null
/** Bumped on every stop, so a finished line from before a stop does not start the queue again. */
let round = 0

/** The recorded file for a line, if there is one. */
export function voiceClip(text: string, locale: string) {
  const line = text.trim()
  const file = VOICE_CLIPS[locale]?.[line] ?? likeClip(line, locale)
  return file ? `/voice/${locale}/${file}` : null
}

const patterns = new Map<string, [RegExp, string][]>()

/**
 * Lines with too many versions to record each one (two colour names in one line) share one recorded line that says
 * the same thing in general words. `VOICE_LIKE` lists them as the game's own text with {placeholders}.
 */
function likeClip(line: string, locale: string) {
  let list = patterns.get(locale)
  if (!list) {
    const escape = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&')
    list = Object.entries(VOICE_LIKE[locale] ?? {}).map(([shape, file]) => [
      new RegExp(`^${shape.split(/\{\w+\}/).map(escape).join('.+?')}$`),
      file,
    ])
    patterns.set(locale, list)
  }
  return list.find(([re]) => re.test(line))?.[1]
}

/** The current line is over: say the waiting one, if any. */
function done(r: number) {
  if (r !== round) return
  current = null
  clip = null
  const n = next
  next = null
  if (n) say(n.text, n.locale)
}

/**
 * A line the browser would not play yet: browsers hold back sound until the child first touches the page, so a line
 * said as a game opens waits here and plays at that first touch (unless another line has been said by then).
 */
let blocked: HTMLAudioElement | null = null

function playBlocked() {
  const a = blocked
  blocked = null
  if (a && a === clip) a.play()?.catch(() => done(round))
}

function playRecorded(text: string, url: string, locale: string) {
  if (typeof Audio === 'undefined') return false
  const r = round
  const a = new Audio(url)
  clip = a
  current = text
  // The file could not be loaded or played: say the line with the browser's voice instead of staying silent.
  const failed = () => {
    if (clip !== a || r !== round) return
    clip = null
    speakAloud(text, locale)
  }
  a.addEventListener?.('ended', () => clip === a && done(r))
  a.addEventListener?.('error', failed)
  try {
    // Some browsers (and test DOMs) return nothing here, others a promise that rejects when audio is blocked.
    a.play()?.catch((e: unknown) => {
      if (clip !== a || r !== round) return
      if ((e as { name?: string })?.name !== 'NotAllowedError') return failed()
      // Not playing yet, so it does not hold up newer lines.
      current = null
      blocked = a
      document.addEventListener('pointerdown', playBlocked, { once: true, capture: true })
      document.addEventListener('keydown', playBlocked, { once: true, capture: true })
    })
  } catch {
    clip = null
    current = null
    return false
  }
  return true
}

const LANG: Record<string, string> = { hu: 'hu-HU', en: 'en-GB' }

function pickVoice(lang: string) {
  const voices = window.speechSynthesis.getVoices()
  const base = lang.slice(0, 2)
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.toLowerCase().startsWith(base))
}

/** The browser's own speech, a little higher and slower than usual. */
function speakAloud(text: string, locale: string) {
  const r = round
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return done(r)
  const lang = LANG[locale] ?? 'en-GB'
  const voice = pickVoice(lang)
  // No voice for this language: better silent than the words read in another language's accent.
  if (!voice && window.speechSynthesis.getVoices().length) return done(r)
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  if (voice) u.voice = voice
  u.pitch = 1.35
  u.rate = 0.92
  current = text
  u.onend = () => done(r)
  u.onerror = () => done(r)
  window.speechSynthesis.speak(u)
}

function say(text: string, locale: string) {
  // A line that never got to play (sound held back) is simply replaced.
  if (blocked) {
    blocked = null
    clip = null
  }
  const url = voiceClip(text, locale)
  if (url && playRecorded(text, url, locale)) return
  speakAloud(text, locale)
}

export function speak(text: string, locale: string, force = false) {
  if (typeof window === 'undefined') return
  if (sound.isMuted() && !force) return
  if (current) {
    // Already saying it: nothing to add. Otherwise it waits for the current line to end.
    if (current === text) next = null
    else next = { text, locale }
    return
  }
  say(text, locale)
}

/** Stops at once (leaving a game or the room). */
export function stopSpeaking() {
  round++
  try {
    clip?.pause()
  } catch {
    // not playing
  }
  clip = null
  blocked = null
  current = null
  next = null
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

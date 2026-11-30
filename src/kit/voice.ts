import { sound } from './sound'
import { VOICE_CLIPS } from './voiceClips'

/**
 * The monster's voice. Lines that were recorded (see voiceClips.ts) play from their files; any other line falls
 * back to the browser's own speech, a little higher and slower than usual. Silent when sound is off.
 */
let clip: HTMLAudioElement | null = null

/** The recorded file for a line, if there is one. */
export function voiceClip(text: string, locale: string) {
  const file = VOICE_CLIPS[locale]?.[text.trim()]
  return file ? `/voice/${locale}/${file}` : null
}

/**
 * A line the browser would not play yet: browsers hold back sound until the child first touches the page, so a line
 * said as a game opens waits here and plays at that first touch (unless another line has been said by then).
 */
let waiting: HTMLAudioElement | null = null

function playWaiting() {
  const a = waiting
  waiting = null
  if (a && a === clip) a.play()?.catch(() => undefined)
}

function playRecorded(url: string, fallback: () => void) {
  if (typeof Audio === 'undefined') return false
  stopSpeaking()
  const a = new Audio(url)
  clip = a
  // The file could not be loaded or played: say the line with the browser's voice instead of staying silent.
  const failed = () => {
    if (clip !== a) return
    clip = null
    fallback()
  }
  a.addEventListener?.('error', failed)
  try {
    // Some browsers (and test DOMs) return nothing here, others a promise that rejects when audio is blocked.
    a.play()?.catch((e: unknown) => {
      if (clip !== a) return
      if ((e as { name?: string })?.name !== 'NotAllowedError') return failed()
      waiting = a
      document.addEventListener('pointerdown', playWaiting, { once: true, capture: true })
      document.addEventListener('keydown', playWaiting, { once: true, capture: true })
    })
  } catch {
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

export function speak(text: string, locale: string, force = false) {
  if (typeof window === 'undefined') return
  if (sound.isMuted() && !force) return
  const url = voiceClip(text, locale)
  if (url && playRecorded(url, () => speakAloud(text, locale))) return
  speakAloud(text, locale)
}

/** The browser's own speech, a little higher and slower than usual. */
function speakAloud(text: string, locale: string) {
  if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return
  const lang = LANG[locale] ?? 'en-GB'
  const voice = pickVoice(lang)
  // No voice for this language: better silent than the words read in another language's accent.
  if (!voice && window.speechSynthesis.getVoices().length) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  if (voice) u.voice = voice
  u.pitch = 1.35
  u.rate = 0.92
  stopSpeaking()
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  try {
    clip?.pause()
  } catch {
    // not playing
  }
  clip = null
  waiting = null
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

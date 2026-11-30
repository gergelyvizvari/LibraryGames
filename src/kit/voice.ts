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

function playRecorded(url: string) {
  if (typeof Audio === 'undefined') return false
  stopSpeaking()
  clip = new Audio(url)
  void clip.play().catch(() => undefined)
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
  if (url && playRecorded(url)) return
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
  if (clip) {
    clip.pause()
    clip = null
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

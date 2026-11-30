import { sound } from '../../kit/sound'

/**
 * The monster's voice: the browser's own speech, in the player's language, a little higher and slower than usual.
 * A stand-in for recorded lines; silent when sound is off or the browser has no voice for the language.
 */
const LANG: Record<string, string> = { hu: 'hu-HU', en: 'en-GB' }

function pickVoice(lang: string) {
  const voices = window.speechSynthesis.getVoices()
  const base = lang.slice(0, 2)
  return voices.find((v) => v.lang === lang) ?? voices.find((v) => v.lang.toLowerCase().startsWith(base))
}

export function speak(text: string, locale: string, force = false) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return
  if (sound.isMuted() && !force) return
  const lang = LANG[locale] ?? 'en-GB'
  const voice = pickVoice(lang)
  // No voice for this language: better silent than the words read in another language's accent.
  if (!voice && window.speechSynthesis.getVoices().length) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  if (voice) u.voice = voice
  u.pitch = 1.35
  u.rate = 0.92
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

import { describe, expect, it } from 'vitest'
import { voiceClip } from './voice'
import { VOICE_CLIPS } from './voiceClips'

describe('recorded voice lines', () => {
  it('finds the file for a recorded line, and nothing for other lines', () => {
    expect(voiceClip('Pontosan ennyit kérek: 7!', 'hu')).toMatch(/^\/voice\/hu\/\w+\.mp3$/)
    expect(voiceClip('Szia! Én vagyok Kukac!', 'hu')).toBeNull()
    expect(voiceClip('Pontosan ennyit kérek: 7!', 'en')).toBeNull()
  })

  it('has every listed file in public/voice', () => {
    const files = Object.keys(import.meta.glob('/public/voice/**/*.mp3'))
    for (const [locale, lines] of Object.entries(VOICE_CLIPS))
      for (const file of Object.values(lines)) expect(files, file).toContain(`/public/voice/${locale}/${file}`)
  })
})

describe('saying lines', () => {
  it('finishes a started line, then says only the newest waiting one', async () => {
    const { speak, stopSpeaking } = await import('./voice')
    const played: FakeAudio[] = []
    class FakeAudio extends EventTarget {
      constructor(public src: string) {
        super()
        played.push(this)
      }
      play() {
        return Promise.resolve()
      }
      pause() {}
    }
    const real = globalThis.Audio
    globalThis.Audio = FakeAudio as unknown as typeof Audio
    try {
      const lines = Object.keys(VOICE_CLIPS.hu).slice(0, 3)
      speak(lines[0], 'hu')
      speak(lines[1], 'hu')
      speak(lines[2], 'hu')
      expect(played.map((a) => a.src)).toEqual([voiceClip(lines[0], 'hu')])
      played[0].dispatchEvent(new Event('ended'))
      expect(played.map((a) => a.src)).toEqual([voiceClip(lines[0], 'hu'), voiceClip(lines[2], 'hu')])
      stopSpeaking()
      speak(lines[1], 'hu')
      expect(played.at(-1)?.src).toBe(voiceClip(lines[1], 'hu'))
      stopSpeaking()
    } finally {
      globalThis.Audio = real
    }
  })
})

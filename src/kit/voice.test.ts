import { describe, expect, it } from 'vitest'
import { voiceClip } from './voice'
import { VOICE_CLIPS } from './voiceClips'
import { existsSync } from 'node:fs'

describe('recorded voice lines', () => {
  it('finds the file for a recorded line, and nothing for other lines', () => {
    expect(voiceClip('Pontosan ennyit kérek: 7!', 'hu')).toMatch(/^\/voice\/hu\/\w+\.mp3$/)
    expect(voiceClip('Szia! Én vagyok Kukac!', 'hu')).toBeNull()
    expect(voiceClip('Pontosan ennyit kérek: 7!', 'en')).toBeNull()
  })

  it('has every listed file in public/voice', () => {
    for (const [locale, lines] of Object.entries(VOICE_CLIPS))
      for (const file of Object.values(lines)) expect(existsSync(`public/voice/${locale}/${file}`), file).toBe(true)
  })
})

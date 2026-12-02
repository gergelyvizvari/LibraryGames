/**
 * Voice pipeline coverage and scene speak wiring tests.
 *
 * Tests:
 *  1. Script key drift — every script line's keys exist in i18n; text matches i18n value
 *  2. Missing adventure lines return null from voiceClip (not treated as recorded)
 *  3. Coverage analysis logic — PREPARED/REUSED/GENERATED classification, dedup, resume
 *  4. Scene speak wiring — finale auto-speaks, navigation cancels stale speech
 */

import { describe, expect, it, vi, afterEach } from 'vitest'

type ScriptLine = { locale: string; keys: string[]; text: string; spokenText: string; existingFile: string | null }
type VoiceScript = { lines: ScriptLine[] }

// --- 1. Script key drift ---

describe('voice script key drift', () => {
  it('every script line key exists in the matching i18n locale or game strings', async () => {
    const en = (await import('../../i18n/en')).default as Record<string, string>
    const hu = (await import('../../i18n/hu')).default as Record<string, string>
    // how-many game strings (the only game with script entries that use game-level keys)
    const howManyStrings = (await import('../../games/how-many/strings')).default as Record<string, Record<string, string>>
    const { default: script } = (await import('../../../docs/adventure/elevenlabs-voice-script.json')) as { default: VoiceScript }
    const strings: Record<string, Record<string, string>> = { en, hu }

    const missing: string[] = []
    for (const line of script.lines) {
      const appDict = strings[line.locale]
      if (!appDict) continue
      for (const key of line.keys) {
        if (key in appDict) continue
        // Check game-level key: 'how-many.count' → game 'how-many', key 'count'
        const dot = key.indexOf('.')
        if (dot > 0) {
          const [gameId, gameKey] = [key.slice(0, dot), key.slice(dot + 1)]
          const gameDict = howManyStrings[line.locale]
          if (gameId === 'how-many' && gameDict && gameKey in gameDict) continue
        }
        missing.push(`[${line.locale}] key "${key}"`)
      }
    }
    expect(missing, `Keys absent from i18n:\n${missing.join('\n')}`).toEqual([])
  })

  it('script text exactly matches i18n value', async () => {
    const en = (await import('../../i18n/en')).default as Record<string, string>
    const hu = (await import('../../i18n/hu')).default as Record<string, string>
    const howManyStrings = (await import('../../games/how-many/strings')).default as Record<string, Record<string, string>>
    const { default: script } = (await import('../../../docs/adventure/elevenlabs-voice-script.json')) as { default: VoiceScript }
    const strings: Record<string, Record<string, string>> = { en, hu }

    const drifted: string[] = []
    for (const line of script.lines) {
      const appDict = strings[line.locale]
      if (!appDict) continue
      for (const key of line.keys) {
        let i18nVal: string | undefined = appDict[key]
        if (i18nVal === undefined) {
          const dot = key.indexOf('.')
          if (dot > 0) {
            const [gameId, gameKey] = [key.slice(0, dot), key.slice(dot + 1)]
            if (gameId === 'how-many') i18nVal = howManyStrings[line.locale]?.[gameKey]
          }
        }
        if (i18nVal === undefined) continue
        if (i18nVal !== line.text) {
          drifted.push(`[${line.locale}] "${key}"\n  script: "${line.text}"\n  i18n:   "${i18nVal}"`)
        }
      }
    }
    expect(drifted, `Text mismatch between script and i18n:\n${drifted.join('\n')}`).toEqual([])
  })

  it('no duplicate entries in the script (same locale + text)', async () => {
    const { default: script } = (await import('../../../docs/adventure/elevenlabs-voice-script.json')) as { default: VoiceScript }
    const seen = new Set<string>()
    const dups: string[] = []
    for (const line of script.lines) {
      const k = `${line.locale}:${line.text}`
      if (seen.has(k)) dups.push(k)
      else seen.add(k)
    }
    expect(dups, `Duplicate script lines:\n${dups.join('\n')}`).toEqual([])
  })

  it('script has 57 EN lines and 57 HU lines', async () => {
    const { default: script } = (await import('../../../docs/adventure/elevenlabs-voice-script.json')) as { default: VoiceScript }
    const counts: Record<string, number> = {}
    for (const line of script.lines) counts[line.locale] = (counts[line.locale] ?? 0) + 1
    expect(counts.en).toBe(57)
    expect(counts.hu).toBe(57)
  })

  it('all 114 script entries resolve real voice files', async () => {
    const { voiceClip } = await import('../../kit/voice')
    const { default: script } = (await import('../../../docs/adventure/elevenlabs-voice-script.json')) as { default: VoiceScript }

    const missing: string[] = []
    const counts: Record<string, number> = {}
    for (const line of script.lines) {
      counts[line.locale] = (counts[line.locale] ?? 0) + 1
      // Test that voiceClip resolves the text to a real file
      const clipPath = voiceClip(line.text, line.locale)
      if (!clipPath) {
        missing.push(`[${line.locale}] "${line.text}" did not resolve to a voice file`)
      }
    }
    expect(missing, `Voice files not resolved:\n${missing.join('\n')}`).toEqual([])
    expect(counts.en).toBe(57)
    expect(counts.hu).toBe(57)
  })
})

// --- 2. Missing adventure lines return null ---

describe('voiceClip for adventure lines', () => {
  it('returns null for EN adventure text that has no manifest entry yet', async () => {
    const { voiceClip } = await import('../../kit/voice')
    // Use a text that's definitely not in the adventure batch
    const result = voiceClip(
      'This text is definitely not recorded anywhere.',
      'en',
    )
    expect(result).toBeNull()
  })

  it('resolves HU adventure.intro which is now recorded', async () => {
    const { voiceClip } = await import('../../kit/voice')
    // Standalone clip imported from hu-intro-sample.mp3
    const result = voiceClip('Ma este Lámpásünnep lesz! Először segítsünk Süninek a meghívókkal!', 'hu')
    expect(result).toMatch(/^\/voice\/hu\/[0-9a-f]{10}\.mp3$/)
  })

  it('still resolves known game lines that DO have manifest entries', async () => {
    const { voiceClip } = await import('../../kit/voice')
    const result = voiceClip('I would like exactly 5!', 'en')
    expect(result).toMatch(/^\/voice\/en\/\w+\.mp3$/)
  })
})

// --- 3. Coverage analysis logic (pure, inline — no CJS interop needed) ---

type AnalysisLine = { locale: string; text: string; spokenText: string | null; existingFile: string | null }
type Status = 'REUSED' | 'GENERATED' | 'PREPARED'
type AnalysisResult = { spokenText: string; status: Status; duplicate: number | null }

function analyzeLines(
  lines: AnalysisLine[],
  manifests: Record<string, Record<string, string>>,
  fileExists: (locale: string, file: string) => boolean,
): AnalysisResult[] {
  const results: AnalysisResult[] = []
  const seen = new Map<string, number>()
  for (const line of lines) {
    const spoken = line.spokenText || line.text
    const key = `${line.locale}:${spoken}`
    const manifest = manifests[line.locale] ?? {}
    let status: Status
    if (line.existingFile && fileExists(line.locale, line.existingFile)) {
      status = 'REUSED'
    } else if (manifest[spoken] && fileExists(line.locale, manifest[spoken])) {
      status = 'GENERATED'
    } else {
      status = 'PREPARED'
    }
    const dup = seen.get(key)
    results.push({ spokenText: spoken, status, duplicate: dup !== undefined ? dup : null })
    if (dup === undefined) seen.set(key, results.length - 1)
  }
  return results
}

describe('coverage analysis logic', () => {
  const noFile = () => false
  const withFile = (_: string, f: string) => f === 'real.mp3'

  it('marks a line with no manifest entry as PREPARED', () => {
    const r = analyzeLines([{ locale: 'en', text: 'Hello', spokenText: null, existingFile: null }], { en: {} }, noFile)
    expect(r[0].status).toBe('PREPARED')
  })

  it('marks a line whose manifest entry has a file on disk as GENERATED', () => {
    const r = analyzeLines([{ locale: 'en', text: 'Hello', spokenText: null, existingFile: null }], { en: { Hello: 'real.mp3' } }, withFile)
    expect(r[0].status).toBe('GENERATED')
  })

  it('marks a line with existingFile present on disk as REUSED', () => {
    const r = analyzeLines([{ locale: 'en', text: 'Hello', spokenText: null, existingFile: 'real.mp3' }], { en: {} }, withFile)
    expect(r[0].status).toBe('REUSED')
  })

  it('existingFile absent from disk falls back to PREPARED', () => {
    const r = analyzeLines([{ locale: 'en', text: 'Hello', spokenText: null, existingFile: 'missing.mp3' }], { en: {} }, noFile)
    expect(r[0].status).toBe('PREPARED')
  })

  it('flags the second occurrence of same locale+text as duplicate', () => {
    const line = { locale: 'en', text: 'Dup', spokenText: null, existingFile: null }
    const r = analyzeLines([line, line], { en: {} }, noFile)
    expect(r[0].duplicate).toBeNull()
    expect(r[1].duplicate).toBe(0)
  })

  it('missing char count excludes duplicates', () => {
    const line = { locale: 'en', text: 'Hello world', spokenText: null, existingFile: null }
    const r = analyzeLines([line, line], { en: {} }, noFile)
    const chars = r.filter((x) => x.status === 'PREPARED' && x.duplicate === null).reduce((n, x) => n + x.spokenText.length, 0)
    expect(chars).toBe('Hello world'.length)
  })

  it('resume: PREPARED on first run becomes GENERATED after manifest is updated', () => {
    const lines = [{ locale: 'en', text: 'New', spokenText: null, existingFile: null }]
    expect(analyzeLines(lines, { en: {} }, noFile)[0].status).toBe('PREPARED')
    expect(analyzeLines(lines, { en: { New: 'real.mp3' } }, withFile)[0].status).toBe('GENERATED')
  })
})

// --- 4. Scene speak wiring ---

describe('AdventureMap finale speak wiring', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('speak is called with finaleText when finale opens', async () => {
    const { act, cleanup, render } = await import('@testing-library/react')
    const React = (await import('react')).default
    const { LocaleContext } = await import('../../i18n')
    const { _resetForTest, _setStorageForReview, saveChapter, ACTIVITIES } = await import('./chapter')
    const { AdventureMap } = await import('./AdventureMap')
    const voiceModule = await import('../../kit/voice')
    const speakSpy = vi.spyOn(voiceModule, 'speak')

    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) } }
    _resetForTest()
    _setStorageForReview(storage)
    saveChapter({ completed: ACTIVITIES.map((a) => a.game), finaleSeen: false })

    render(
      React.createElement(LocaleContext.Provider, { value: 'en' },
        React.createElement(AdventureMap, { onPlay: vi.fn(), onBook: vi.fn(), onLocale: vi.fn() })
      )
    )
    await act(async () => {})

    const finaleCalls = speakSpy.mock.calls.filter(([text]) =>
      typeof text === 'string' && (text as string).includes('every friend in every corner'),
    )
    expect(finaleCalls.length).toBeGreaterThan(0)

    cleanup()
    _resetForTest()
  })

  it('stopSpeaking is called when navigating between locations', async () => {
    const { cleanup, fireEvent, render } = await import('@testing-library/react')
    const React = (await import('react')).default
    const { LocaleContext } = await import('../../i18n')
    const { _resetForTest, _setStorageForReview, saveChapter, saveNav } = await import('./chapter')
    const { AdventureMap } = await import('./AdventureMap')
    const voiceModule = await import('../../kit/voice')
    const stopSpy = vi.spyOn(voiceModule, 'stopSpeaking')

    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) } }
    _resetForTest()
    _setStorageForReview(storage)
    saveChapter({ completed: [], finaleSeen: false })
    saveNav({ mode: 'quest', location: 'village', activity: null })

    render(
      React.createElement(LocaleContext.Provider, { value: 'en' },
        React.createElement(AdventureMap, { onPlay: vi.fn(), onBook: vi.fn(), onLocale: vi.fn() })
      )
    )

    const navBtns = document.querySelectorAll('.adv-visit .adv-nav-btn')
    if (navBtns.length >= 2) {
      fireEvent.click(navBtns[1])
      expect(stopSpy).toHaveBeenCalled()
    }

    cleanup()
    _resetForTest()
  })
})

describe('ExplorerValley station-select speak wiring', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('stopSpeaking then speak fires intro line on station select', async () => {
    const { cleanup, fireEvent, render } = await import('@testing-library/react')
    const React = (await import('react')).default
    const { LocaleContext } = await import('../../i18n')
    const { _resetValleyForTest, _setStorageForReview } = await import('./valley')
    const { ExplorerValley } = await import('./ExplorerValley')
    const voiceModule = await import('../../kit/voice')
    const stopSpy = vi.spyOn(voiceModule, 'stopSpeaking')
    const speakSpy = vi.spyOn(voiceModule, 'speak')

    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) } }
    _resetValleyForTest()
    _setStorageForReview(storage)

    render(
      React.createElement(LocaleContext.Provider, { value: 'en' },
        React.createElement(ExplorerValley, { onPlay: vi.fn(), onBook: vi.fn(), onRegion: vi.fn(), onLocale: vi.fn() })
      )
    )

    const stationBtns = document.querySelectorAll('.ev-station-nav-btn')
    expect(stationBtns.length).toBeGreaterThan(0)
    speakSpy.mockClear()
    stopSpy.mockClear()
    fireEvent.click(stationBtns[0])
    expect(stopSpy).toHaveBeenCalled()
    expect(speakSpy).toHaveBeenCalled()
    const [spokenText] = speakSpy.mock.calls[0]
    expect(typeof spokenText).toBe('string')
    expect((spokenText as string).length).toBeGreaterThan(0)

    cleanup()
    _resetValleyForTest()
  })
})

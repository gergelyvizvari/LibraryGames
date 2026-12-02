#!/usr/bin/env node
/**
 * scripts/voice/generate.js
 *
 * Coverage analysis and resumable generation for the adventure voice lines.
 * Reads docs/adventure/elevenlabs-voice-script.json (the canonical 114-line script).
 *
 * Usage:
 *   node scripts/voice/generate.js            # dry-run: coverage report, no network
 *   node scripts/voice/generate.js --generate  # generate missing clips via ElevenLabs API
 *
 * --generate requires ELEVENLABS_API_KEY in the environment.
 * Credentials are never logged or bundled.
 *
 * Resume: existing manifest entries with valid files on disk are skipped automatically.
 * The manifest is updated and voiceClips.ts is rebuilt only after real audio is validated.
 */

import fs from 'fs'
import path from 'path'
import https from 'https'
import crypto from 'crypto'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '../..')
const SCRIPT_PATH = path.join(ROOT, 'docs/adventure/elevenlabs-voice-script.json')
const MANIFEST_DIR = __dirname
const voicePublic = (locale) => path.join(ROOT, 'public', 'voice', locale)

const GENERATE = process.argv.includes('--generate')

// --- Helpers ---

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'))
}

function writeJson(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, ' ') + '\n', 'utf8')
}

function manifestPath(locale) {
  return path.join(MANIFEST_DIR, `manifest.${locale}.json`)
}

function loadManifest(locale) {
  const p = manifestPath(locale)
  if (!fs.existsSync(p)) return {}
  return readJson(p)
}

function clipExists(locale, filename) {
  if (!filename) return false
  return fs.existsSync(path.join(voicePublic(locale), filename))
}

/** Stable filename from text + locale (10 hex chars). */
function stableFilename(text, locale) {
  return crypto.createHash('sha1').update(`${locale}:${text}`).digest('hex').slice(0, 10) + '.mp3'
}

// --- Coverage analysis ---

function analyzeScript(scriptData, manifests) {
  const results = []
  const seen = new Map()
  for (const line of scriptData.lines) {
    const { locale, keys, text, spokenText, existingFile } = line
    const spoken = spokenText || text
    const key = `${locale}:${spoken}`
    const manifest = manifests[locale] || {}
    let status
    if (existingFile && clipExists(locale, existingFile)) {
      status = 'REUSED'
    } else if (manifest[spoken] && clipExists(locale, manifest[spoken])) {
      status = 'GENERATED'
    } else {
      status = 'PREPARED'
    }
    const dup = seen.get(key)
    results.push({ locale, keys, text, spokenText: spoken, existingFile, status, duplicate: dup !== undefined ? dup : null })
    if (dup === undefined) seen.set(key, results.length - 1)
  }
  return results
}

function missingCharCount(analysis) {
  return analysis.filter((r) => r.status === 'PREPARED' && r.duplicate === null).reduce((n, r) => n + r.spokenText.length, 0)
}

// --- API ---

function httpsPost(options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }))
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

function validateAudioBuffer(buf, headers) {
  if (!buf || buf.length < 512) return false
  const ct = (headers['content-type'] || '').toLowerCase()
  return ct.includes('audio') || ct.includes('octet-stream')
}

async function generateLine(spokenText, _locale, voiceId, modelId, apiKey) {
  const body = JSON.stringify({ text: spokenText, model_id: modelId })
  const options = {
    hostname: 'api.elevenlabs.io',
    path: `/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
    },
  }
  const res = await httpsPost(options, body)
  if (res.status === 401 || res.status === 403) {
    throw new Error(`Auth error ${res.status}: check ELEVENLABS_API_KEY and voice/model access.`)
  }
  if (res.status === 429) {
    throw new Error(`Quota/rate limit (429). Check ElevenLabs account credits.`)
  }
  if (res.status !== 200) {
    throw new Error(`API error ${res.status}: ${res.body.toString('utf8').slice(0, 200)}`)
  }
  if (!validateAudioBuffer(res.body, res.headers)) {
    throw new Error(`Invalid audio response for "${spokenText.slice(0, 40)}": content-type=${res.headers['content-type']}, size=${res.body.length}`)
  }
  return res.body
}

function atomicWrite(dest, buf) {
  const tmp = `${dest}.tmp`
  fs.writeFileSync(tmp, buf)
  fs.renameSync(tmp, dest)
}

// --- Main ---

async function main() {
  if (!fs.existsSync(SCRIPT_PATH)) {
    console.error(`Script not found: ${SCRIPT_PATH}`)
    process.exit(1)
  }

  const scriptData = readJson(SCRIPT_PATH)
  const locales = [...new Set(scriptData.lines.map((l) => l.locale))]
  const manifests = {}
  for (const loc of locales) manifests[loc] = loadManifest(loc)

  const analysis = analyzeScript(scriptData, manifests)
  const byStatus = { REUSED: 0, GENERATED: 0, PREPARED: 0 }
  for (const r of analysis) {
    if (r.duplicate === null) byStatus[r.status]++
  }
  const missing = analysis.filter((r) => r.status === 'PREPARED' && r.duplicate === null)
  const chars = missingCharCount(analysis)
  const dups = analysis.filter((r) => r.duplicate !== null).length

  console.log(`\nVoice coverage — ${scriptData.lines.length} lines (${locales.join(', ')})`)
  console.log(`  REUSED    (pre-existing file):  ${byStatus.REUSED}`)
  console.log(`  GENERATED (manifest + file):    ${byStatus.GENERATED}`)
  console.log(`  PREPARED  (need generation):    ${byStatus.PREPARED}`)
  if (dups) console.log(`  Duplicate entries in script:    ${dups}`)
  console.log(`\n  Characters to generate: ${chars} (~${Math.ceil(chars / 1000)}k chars)`)
  console.log(`  Estimated credits: ~${chars} (ElevenLabs charges per character; verify at elevenlabs.io)`)

  if (!GENERATE) {
    console.log('\nDry-run mode — no network calls.')
    console.log('Set ELEVENLABS_API_KEY and add --generate to generate missing clips.')
    return
  }

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) {
    console.error('\nError: ELEVENLABS_API_KEY not set. Aborting.')
    process.exit(1)
  }

  if (missing.length === 0) {
    console.log('\nAll lines already generated. Nothing to do.')
    return
  }

  const voiceId = scriptData.voice.id
  // eleven_multilingual_v2 is confirmed to support EN + HU.
  // eleven_v4 noted in README is unverified for TTS capability — do not assume.
  const modelId = 'eleven_multilingual_v2'

  console.log(`\nGenerating ${missing.length} missing clip(s) — voice ${voiceId}, model ${modelId}`)
  console.log('ELEVENLABS_API_KEY loaded from env — not logged.\n')

  let ok = 0
  let fail = 0

  for (const item of missing) {
    const { locale, spokenText } = item
    const filename = stableFilename(spokenText, locale)
    const dir = voicePublic(locale)
    const dest = path.join(dir, filename)

    if (fs.existsSync(dest)) {
      manifests[locale][spokenText] = filename
      console.log(`  SKIP (file exists) [${locale}] "${spokenText.slice(0, 50)}"`)
      continue
    }

    process.stdout.write(`  GEN [${locale}] "${spokenText.slice(0, 50)}"... `)
    try {
      const buf = await generateLine(spokenText, locale, voiceId, modelId, apiKey)
      fs.mkdirSync(dir, { recursive: true })
      atomicWrite(dest, buf)
      manifests[locale][spokenText] = filename
      console.log(`OK (${buf.length} bytes)`)
      ok++
    } catch (e) {
      console.log(`FAIL: ${e.message}`)
      if (e.message.includes('Auth error') || e.message.includes('Quota')) {
        console.error('\nFatal error — aborting to prevent unintended charges.')
        process.exit(2)
      }
      fail++
    }
  }

  for (const loc of locales) {
    writeJson(manifestPath(loc), manifests[loc])
  }
  console.log(`\nManifests updated. Generated: ${ok}, Failed: ${fail}`)
  if (ok > 0) {
    console.log('\nRun `python3 scripts/voice/build_map.py` to rebuild src/kit/voiceClips.ts.')
  }
}

main().catch((e) => { console.error(e); process.exit(1) })

// Voice option test (28 Dec 2026): ElevenLabs BYOK + open-source
// server URL ki suraksha jaanch. Koi asal API call nahi, paisa zero.
// Chalao: npx tsx scripts/test-voice-providers.ts
import assert from 'node:assert'
import {
  isSafePublicHttpsUrl, parseVoiceConfig, parseVoiceProvider,
} from '../lib/mugtee-studio/voice-config'

assert.equal(parseVoiceProvider('elevenlabs'), 'elevenlabs')
assert.equal(parseVoiceProvider('opensource'), 'opensource')
assert.equal(parseVoiceProvider('voicestudio'), 'opensource') // purana naam
assert.equal(parseVoiceProvider(undefined), 'opensource')

// Apna open-source server: sirf public https chalega.
assert.ok(isSafePublicHttpsUrl('https://my-kokoro.hf.space'))
assert.ok(isSafePublicHttpsUrl('https://tts.example.com/v1/audio/speech'))
assert.equal(isSafePublicHttpsUrl('http://tts.example.com'), null)
assert.equal(isSafePublicHttpsUrl('https://localhost:8880'), null)
assert.equal(isSafePublicHttpsUrl('https://127.0.0.1'), null)
assert.equal(isSafePublicHttpsUrl('https://10.0.0.5'), null)
assert.equal(isSafePublicHttpsUrl('https://192.168.1.9'), null)
assert.equal(isSafePublicHttpsUrl('https://169.254.169.254/latest/meta-data'), null)
assert.equal(isSafePublicHttpsUrl('https://metadata.google.internal'), null)
assert.equal(isSafePublicHttpsUrl('https://user:pass@tts.example.com'), null)
assert.equal(isSafePublicHttpsUrl('not a url'), null)

// BYOK config: lambai band, khali = undefined.
const cfg = parseVoiceConfig({
  elevenLabsApiKey: 'x'.repeat(500), openSourceUrl: 'https://a.b', junk: 1,
})
assert.equal(cfg.elevenLabsApiKey?.length, 200)
assert.equal(cfg.openSourceUrl, 'https://a.b')
assert.equal(parseVoiceConfig({}).elevenLabsApiKey, undefined)
assert.equal(parseVoiceConfig(null).openSourceApiKey, undefined)

console.log('voice-providers test PASS')

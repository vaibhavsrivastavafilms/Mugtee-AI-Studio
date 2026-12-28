import 'server-only'
import { synthesizeKokoroTts, synthesizePiperTts, synthesizeVoiceStudioTts } from '@/lib/voice/local-tts.server'
import { synthesizeHindiTts } from './hindi-tts.server'
import { geminiTts } from './gemini.server'
import {
  isSafePublicHttpsUrl, type VoiceConfigInput, type VoiceProviderChoice,
} from './voice-config'

export { parseVoiceConfig, parseVoiceProvider } from './voice-config'
export type { VoiceConfigInput, VoiceProviderChoice } from './voice-config'

// Awaaz ke teen raaste (Vaibhav, 28 Dec 2026):
// 1) ElevenLabs — server par ELEVENLABS_API_KEY ho, ya user apni key
//    Director mein dale (BYOK). User ki key sirf usi render request mein
//    aati hai, server use save/log nahi karta, kaam khatm to khatm.
// 2) Open-source — VoiceStudio (sirf free plan, licence lock) / Kokoro /
//    Piper worker, server env se; ya user apna open-source TTS server
//    (OpenAI-compatible /v1/audio/speech) URL + API key de sakta hai.
// 3) Free Hindi TTS fallback — video kabhi silent nahi banega.
// Jo raasta asal mein chala wahi route naam milega, jhootha label nahi.


const MAX_AUDIO_BYTES = 6_000_000

function looksLikeAudio(buf: Buffer): boolean {
  if (buf.length < 512) return false
  const head = buf.subarray(0, 12).toString('latin1')
  return head.startsWith('ID3') || buf[0] === 0xff || head.startsWith('RIFF') ||
    head.startsWith('OggS') || head.slice(4, 8) === 'ftyp'
}

async function readAudio(res: Response): Promise<Buffer | null> {
  if (!res.ok) return null
  const len = Number(res.headers.get('content-length') || 0)
  if (len > MAX_AUDIO_BYTES) return null
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > MAX_AUDIO_BYTES) return null
  return looksLikeAudio(buf) ? buf : null
}

// --- ElevenLabs -------------------------------------------------------

function elevenVoiceId(cfg?: VoiceConfigInput, voiceHint?: string): string {
  const user = cfg?.elevenLabsVoiceId?.trim()
  if (user && /^[A-Za-z0-9_-]{8,64}$/.test(user)) return user
  const hint = (voiceHint || '').toLowerCase()
  const female = /mahila|female|ladki|aunty|dadi|nani|mummy|woman|girl/.test(hint)
  const male = /purush|male|ladka|uncle|dada|papa|man|boy|bhaiya/.test(hint)
  if (female && process.env.ELEVENLABS_VOICE_ID_FEMALE) return process.env.ELEVENLABS_VOICE_ID_FEMALE
  if (male && process.env.ELEVENLABS_VOICE_ID_MALE) return process.env.ELEVENLABS_VOICE_ID_MALE
  return process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM'
}

export async function synthesizeElevenLabs(
  text: string, cfg?: VoiceConfigInput, voiceHint?: string,
): Promise<{ buffer: Buffer; route: string } | null> {
  const userKey = cfg?.elevenLabsApiKey?.trim()
  const key = userKey || process.env.ELEVENLABS_API_KEY?.trim()
  if (!key || key.length < 16 || key.length > 200 || !text.trim()) return null
  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${elevenVoiceId(cfg, voiceHint)}`,
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({
          text: text.slice(0, 2500),
          model_id: process.env.ELEVENLABS_MODEL_ID?.trim() || 'eleven_multilingual_v2',
          voice_settings: { stability: 0.55, similarity_boost: 0.8 },
        }),
        signal: AbortSignal.timeout(60_000),
      })
    const buf = await readAudio(res)
    return buf ? { buffer: buf, route: userKey ? 'elevenlabs-byok' : 'elevenlabs' } : null
  } catch { return null }
}

// --- Open-source (user ka apna server) --------------------------------

export async function synthesizeOpenSourceUserServer(
  text: string, cfg?: VoiceConfigInput,
): Promise<{ buffer: Buffer; route: string } | null> {
  const raw = cfg?.openSourceUrl?.trim()
  if (!raw || !text.trim()) return null
  const base = isSafePublicHttpsUrl(raw)
  if (!base) return null
  const url = base.pathname.includes('/v1/audio/speech')
    ? base.toString()
    : `${base.toString().replace(/\/$/, '')}/v1/audio/speech`
  const key = cfg?.openSourceApiKey?.trim()
  try {
    const res = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify({
        model: (cfg?.openSourceModel?.trim() || 'kokoro').slice(0, 80),
        input: text.slice(0, 2500),
        voice: (cfg?.openSourceVoice?.trim() || 'default').slice(0, 80),
        response_format: 'mp3',
      }),
      signal: AbortSignal.timeout(60_000),
    })
    const buf = await readAudio(res)
    return buf ? { buffer: buf, route: 'opensource-user-server' } : null
  } catch { return null }
}

// --- Poora chunav ------------------------------------------------------

export async function synthesizeSceneVoice(opts: {
  text: string
  planName: string
  provider: VoiceProviderChoice
  config?: VoiceConfigInput
  voiceHint?: string
  characterName?: string
}): Promise<{ buffer: Buffer | null; route: string }> {
  const { text, planName, provider, config } = opts
  if (!text.trim()) return { buffer: null, route: 'caption-only' }

  if (provider === 'gemini') {
    const gem = await geminiTts(text, { name: opts.characterName || '', voice: opts.voiceHint }).catch(() => null)
    if (gem) return { buffer: gem, route: 'gemini-tts' }
    // Key na ho/fail ho to neeche free raasta — label asal wala milega.
  } else if (provider === 'elevenlabs') {
    // Pushpa complaint fix (28 Dec 2026): ElevenLabs chuna hai to
    // wahi awaaz lagegi. Key na ho ya ElevenLabs fail ho to
    // generation roko aur saaf batao — chup-chaap free/Gemini
    // awaaz kabhi nahi lagegi.
    const hasKey = Boolean(config?.elevenLabsApiKey?.trim() || process.env.ELEVENLABS_API_KEY?.trim())
    if (!hasKey) throw new Error('ELEVENLABS_KEY_MISSING: ElevenLabs awaaz chuni hai lekin API key nahi hai. Generation rok di hai, koi credit nahi kata. Apni key browser mein khud paste karo (key save nahi hoti, chat mein kabhi mat bhejo) ya doosri awaaz chuno.')
    const el = await synthesizeElevenLabs(text, config, opts.voiceHint)
    if (el) return el
    throw new Error('ELEVENLABS_FAILED: ElevenLabs awaaz nahi bani (key galat, credit khatm ya service down ho sakti hai). Generation rok di hai, koi credit nahi kata aur awaaz chup-chaap badli nahi gayi. Key jaanch kar dobara try karo ya doosri awaaz khud chuno.')
  } else {
    // Open-source: pehle user ka apna server (key ke saath ya bina),
    // phir server par lage VoiceStudio/Kokoro/Piper.
    const own = await synthesizeOpenSourceUserServer(text, config)
    if (own) return own
    if (planName === 'free') {
      const vs = await synthesizeVoiceStudioTts(text).catch(() => null)
      if (vs) return { buffer: vs, route: 'voicestudio' }
    }
    // Paid plan par VoiceStudio kabhi nahi (licence lock).
    const ko = await synthesizeKokoroTts(text).catch(() => null)
    if (ko) return { buffer: ko, route: 'kokoro' }
    const pi = await synthesizePiperTts(text).catch(() => null)
    if (pi) return { buffer: pi, route: 'piper' }
  }

  // Proper awaaz pehle (28 Dec 2026 user complaint: 270 credit gaye,
  // awaaz proper nahi aayi). Chuna raasta fail ho to ElevenLabs
  // server-key, phir Gemini natural Hindi — robotic free Hindi TTS
  // sabse aakhri hai, pehle kabhi nahi. Pehle open-source chunne par
  // ElevenLabs try hi nahi hota tha, yahi kharabi thi.
  // ElevenLabs chuna tha to upar hi return/throw ho gaya — yahan
  // sirf Gemini/open-source fail hone par aate hain.
  const el = await synthesizeElevenLabs(text, config, opts.voiceHint).catch(() => null)
  if (el) return el
  if (provider !== 'gemini') {
    const gem = await geminiTts(text, { name: opts.characterName || '', voice: opts.voiceHint }).catch(() => null)
    if (gem) return { buffer: gem, route: 'gemini-tts' }
  }
  const hi = await synthesizeHindiTts(text).catch(() => null)
  if (hi) return { buffer: hi, route: 'hindi-tts-free' }
  return { buffer: null, route: 'caption-only' }
}

/** Health ke liye sthiti — naam/ginti hi, secret kabhi nahi. */
export function voiceStatusSummary(): string {
  const parts: string[] = []
  parts.push(process.env.ELEVENLABS_API_KEY ? 'elevenlabs-server-key' : 'elevenlabs-byok-only')
  const os: string[] = []
  if (process.env.VOICESTUDIO_TTS_URL) os.push('voicestudio')
  if (process.env.KOKORO_TTS_URL) os.push('kokoro')
  if (process.env.PIPER_WORKER_URL || process.env.TOOL_WORKER_URL || process.env.PIPER_MODEL_PATH) os.push('piper')
  parts.push(os.length ? `opensource:${os.join('+')}` : 'opensource-user-server')
  parts.push('hindi-tts-free-fallback')
  return parts.join(' · ')
}

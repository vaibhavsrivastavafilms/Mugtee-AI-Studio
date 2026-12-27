import 'server-only'

// Gemini Mugtee par — Vaibhav, 28 Dec 2026: "Gemini se use kar sakte
// hai mugtee pe" -> "Laga do".
//
// Teen kaam, ek hi server key (GEMINI_API_KEY, Vercel Sensitive env):
//   1. Script brain — Director plan ki voice lines Gemini likhta hai,
//      character/topic/scene ginti Mugtee ke script engine se lock.
//   2. Awaaz — Gemini TTS (voice option 'gemini', aur free awaaz
//      fallback se pehle apne aap bhi try hota hai).
//   3. Tasveer — Nano Banana (gemini-2.5-flash-image) storyboard image.
//
// Paisa suraksha (Vaibhav lock): key sirf server env se, kabhi code /
// frontend / log / response mein nahi. GEMINI_API_ENABLED=0 master band.
// Script aur awaaz free-tier friendly model par hain. Tasveer paid-tier
// par per-image paisa le sakti hai, isliye default mein Gemini image
// sirf tab chalti hai jab saare free image route fail ho jayein;
// GEMINI_IMAGE_ENABLED=1 karne par woh pehle chalegi (exact OK ke baad).
// Har hissa alag band ho sakta hai: GEMINI_SCRIPT_ENABLED=0,
// GEMINI_VOICE_ENABLED=0, GEMINI_IMAGE_ENABLED=0.
// Koi bhi hissa fail ho to purana free raasta chalega — jhootha label nahi.

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta'

function geminiKey(): string | null {
  const key =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GEMINI_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim()
  return key || null
}

function flag(name: string): boolean | null {
  const v = process.env[name]?.trim().toLowerCase()
  if (v === '1' || v === 'true' || v === 'yes') return true
  if (v === '0' || v === 'false' || v === 'no') return false
  return null
}

export function geminiConfigured(): boolean {
  return Boolean(geminiKey()) && flag('GEMINI_API_ENABLED') !== false
}
export function geminiScriptEnabled(): boolean {
  return geminiConfigured() && flag('GEMINI_SCRIPT_ENABLED') !== false
}
export function geminiVoiceEnabled(): boolean {
  return geminiConfigured() && flag('GEMINI_VOICE_ENABLED') !== false
}
export function geminiImageEnabled(): boolean {
  return geminiConfigured() && flag('GEMINI_IMAGE_ENABLED') !== false
}
/** Tasveer pehle Gemini se bane — sirf explicit flag par (paisa wala raasta). */
export function geminiImageFirst(): boolean {
  return geminiImageEnabled() && flag('GEMINI_IMAGE_ENABLED') === true
}

/** Health ke liye sachchai wala status — secret kabhi nahi. */
export function geminiStatus(): string {
  if (!geminiKey()) return 'key-nahi'
  if (flag('GEMINI_API_ENABLED') === false) return 'band'
  const parts: string[] = []
  if (geminiScriptEnabled()) parts.push('script')
  if (geminiVoiceEnabled()) parts.push('voice')
  if (geminiImageEnabled()) parts.push(geminiImageFirst() ? 'image-first' : 'image-fallback')
  return parts.length ? parts.join('+') : 'band'
}

async function geminiCall(
  model: string,
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<any | null> {
  const key = geminiKey()
  if (!key) return null
  try {
    const r = await fetch(`${API_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!r.ok) return null
    return await r.json().catch(() => null)
  } catch {
    return null
  }
}

function partsOf(json: any): any[] {
  const parts = json?.candidates?.[0]?.content?.parts
  return Array.isArray(parts) ? parts : []
}

// ---------- 1. Script brain ----------
export interface GeminiScriptInput {
  idea: string
  mode: string
  topic?: string
  angle?: string
  character: { name: string; look: string; voice: string }
  /** Script engine ki base lines — ginti aur kram lock rahega. */
  baseLines: string[]
  totalSec: number
}
export interface GeminiScriptResult {
  hook: string
  lines: string[]
  caption: string
}

/**
 * Director script Gemini se likhwao. Character, scene ginti aur
 * image prompt Mugtee ke lock se aate hain — Gemini sirf bolne wali
 * lines, hook aur caption behtar karta hai. Jawab jaanch kar hi
 * lagta hai; kuch gadbad ho to null aur base script chalegi.
 */
export async function geminiScript(input: GeminiScriptInput): Promise<GeminiScriptResult | null> {
  if (!geminiScriptEnabled() || input.baseLines.length === 0) return null
  const model = process.env.GEMINI_TEXT_MODEL?.trim() || 'gemini-2.5-flash'
  const n = input.baseLines.length
  const system =
    'Tum Mugtee ho, ek Hindi AI video director. Ek line ke idea par chhoti ' +
    'video script likhte ho. Har scene ki voice line Roman Hindi (Hinglish) ' +
    'mein ho, bolne mein natural, ek saans mein boli ja sake. Devanagari ' +
    'kabhi nahi. Character wahi rahe jo diya hai, naya character mat lao. ' +
    'Pehli line hook hai — sunne wala ruk jaye. Aakhri line seekh ya ' +
    'bulawa ho. Beech ki lines kahani aage badhayein, dohraav na ho. ' +
    'Koi jhootha daava, paisa kamane ka vaada ya galat jaankari nahi.'
  const user = [
    `Idea: ${input.idea}`,
    `Mode: ${input.mode}, kul samay lagbhag ${input.totalSec} second, scene kul ${n}`,
    input.topic ? `Topic: ${input.topic}` : '',
    input.angle ? `Angle: ${input.angle}` : '',
    `Character (lock): ${input.character.name} — ${input.character.look}. Awaaz: ${input.character.voice}`,
    'Base lines (inhi ko behtar karo, ginti bilkul itni hi rakho):',
    ...input.baseLines.map((l, i) => `${i + 1}. ${l}`),
    `Sirf JSON do: {"hook":"...","lines":[${n} lines],"caption":"..."}`,
  ].filter(Boolean).join('\n')

  const json = await geminiCall(model, {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: {
      temperature: 0.9,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          hook: { type: 'STRING' },
          lines: { type: 'ARRAY', items: { type: 'STRING' } },
          caption: { type: 'STRING' },
        },
        required: ['hook', 'lines', 'caption'],
      },
    },
  }, 30000)
  const text = partsOf(json).map((p) => p?.text).filter(Boolean).join('')
  if (!text.trim()) return null
  let parsed: any
  try { parsed = JSON.parse(text) } catch { return null }
  const lines = Array.isArray(parsed?.lines)
    ? parsed.lines.map((l: unknown) => String(l || '').trim())
    : []
  const hook = String(parsed?.hook || '').trim()
  const caption = String(parsed?.caption || '').trim()
  // Jaanch: ginti pakki, har line bolne layak lambai ki, Devanagari nahi.
  const devanagari = /[\u0900-\u097F]/
  if (lines.length !== n) return null
  if (lines.some((l: string) => l.length < 8 || l.length > 240 || devanagari.test(l))) return null
  if (!hook || hook.length > 240 || devanagari.test(hook)) return null
  return { hook, lines, caption: caption && !devanagari.test(caption) ? caption.slice(0, 200) : '' }
}

// ---------- 2. Awaaz (Gemini TTS) ----------
function pickVoice(character?: { name: string; voice?: string }): string {
  const forced = process.env.GEMINI_TTS_VOICE?.trim()
  if (forced) return forced
  const who = `${character?.name || ''} ${character?.voice || ''}`.toLowerCase()
  if (/pui|baby|bacch|bachch|kids/.test(who)) return 'Leda'
  if (/aunty|didi|priya|meena|sunita|mahila|woman|female|ladki|maa|dadi|nani/.test(who)) return 'Kore'
  if (/krishna|hanuman|dev|gambhir|gehri/.test(who)) return 'Charon'
  return 'Puck'
}

function pcmToWav(pcm: Buffer, sampleRate = 24000): Buffer {
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + pcm.length, 4)
  header.write('WAVE', 8)
  header.write('fmt ', 12)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20) // PCM
  header.writeUInt16LE(1, 22) // mono
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(sampleRate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  return Buffer.concat([header, pcm])
}

/** Gemini TTS se Hindi awaaz — WAV bytes, fail ho to null. */
export async function geminiTts(
  text: string,
  character?: { name: string; voice?: string },
): Promise<Buffer | null> {
  if (!geminiVoiceEnabled() || !text.trim()) return null
  const model = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-2.5-flash-preview-tts'
  const json = await geminiCall(model, {
    contents: [{
      role: 'user',
      parts: [{ text: `Read aloud in natural Hindi, warm and clear, like a friendly storyteller: ${text.trim().slice(0, 600)}` }],
    }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: pickVoice(character) } },
      },
    },
  }, 60000)
  const part = partsOf(json).find((p) => p?.inlineData?.data || p?.inline_data?.data)
  const data = part?.inlineData?.data || part?.inline_data?.data
  if (!data) return null
  const pcm = Buffer.from(String(data), 'base64')
  if (pcm.length < 2000) return null
  const mime = String(part?.inlineData?.mimeType || part?.inline_data?.mime_type || '')
  const rate = Number(mime.match(/rate=(\d+)/)?.[1]) || 24000
  return pcmToWav(pcm, rate)
}

// ---------- 3. Tasveer (Nano Banana) ----------
/** Gemini image model se storyboard tasveer — JPEG/PNG bytes ya null. */
export async function geminiImage(
  prompt: string,
  aspect: '9:16' | '16:9',
): Promise<Buffer | null> {
  if (!geminiImageEnabled()) return null
  const model = process.env.GEMINI_IMAGE_MODEL?.trim() || 'gemini-2.5-flash-image'
  const json = await geminiCall(model, {
    contents: [{ role: 'user', parts: [{ text: prompt.slice(0, 1200) }] }],
    generationConfig: {
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: { aspectRatio: aspect },
    },
  }, 120000)
  const part = partsOf(json).find((p) => p?.inlineData?.data || p?.inline_data?.data)
  const data = part?.inlineData?.data || part?.inline_data?.data
  if (!data) return null
  const buf = Buffer.from(String(data), 'base64')
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8
  const isPng = buf[0] === 0x89 && buf[1] === 0x50
  return buf.length > 5000 && (isJpeg || isPng) ? buf : null
}

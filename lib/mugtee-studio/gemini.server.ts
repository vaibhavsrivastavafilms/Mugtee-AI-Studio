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

// Aakhri Gemini galti ka safe record — sirf HTTP status aur Google ka
// error code/message (key kabhi nahi), taaki health se wajah dikhe.
let lastGeminiError = ''
export function geminiLastError(): string {
  return lastGeminiError
}

/** Health ke liye sachchai wala status — secret kabhi nahi. */
export function geminiStatus(): string {
  if (!geminiKey()) return 'key-nahi'
  if (flag('GEMINI_API_ENABLED') === false) return 'band'
  const parts: string[] = []
  if (geminiScriptEnabled()) parts.push('script')
  if (geminiVoiceEnabled()) parts.push('voice')
  if (geminiImageEnabled()) parts.push(geminiImageFirst() ? 'image-first' : 'image-fallback')
  const base = parts.length ? parts.join('+') : 'band'
  return lastGeminiError ? `${base} | last-error: ${lastGeminiError}` : base
}

async function geminiCall(
  model: string,
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<any | null> {
  const key = geminiKey()
  if (!key) return null
  // Ek text model band/quota par ho to doosra text model try karo —
  // 28 Dec raat live par gemini-2.5-flash turant fail ho raha tha,
  // script/research/QC teeno fallback par gir gaye the.
  const models = model === 'gemini-2.5-flash'
    ? [model, 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-flash-latest']
    : [model]
  // 28 Dec raat asal wajah: sab model HTTP 503 UNAVAILABLE (high
  // demand) — key theek thi. 503/429 par thoda ruk kar doosra round.
  for (let round = 0; round < 2; round++) {
   if (round > 0) await new Promise((r) => setTimeout(r, 4000))
   for (const m of models) {
    try {
      const r = await fetch(`${API_BASE}/models/${encodeURIComponent(m)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!r.ok) {
        const errText = await r.text().catch(() => '')
        let detail = ''
        try {
          const e = JSON.parse(errText)?.error
          detail = [e?.status, e?.message].filter(Boolean).join(' ').slice(0, 160)
        } catch { detail = errText.slice(0, 120) }
        lastGeminiError = `${m} HTTP ${r.status}${detail ? ` ${detail}` : ''}`
        console.error('[gemini]', lastGeminiError)
        continue
      }
      const json = await r.json().catch(() => null)
      if (json) { lastGeminiError = ''; return json }
    } catch (err) {
      lastGeminiError = `${m} network/timeout: ${err instanceof Error ? err.name : 'error'}`
      console.error('[gemini]', lastGeminiError)
    }
   }
  }
  return null
}

/** Chhota live probe — health?gemini=probe par asal wajah dikhe. */
export async function geminiProbe(): Promise<string> {
  if (!geminiConfigured()) return geminiStatus()
  const model = process.env.GEMINI_TEXT_MODEL?.trim() || 'gemini-2.5-flash'
  const json = await geminiCall(model, {
    contents: [{ role: 'user', parts: [{ text: 'Reply with the single word: ok' }] }],
    generationConfig: { maxOutputTokens: 5, temperature: 0 },
  }, 20000)
  const text = partsOf(json).map((p) => p?.text).filter(Boolean).join('').trim()
  return text ? `probe-ok (${model})` : `probe-fail: ${lastGeminiError || 'empty-response'}`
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

// ---------- 4. Research karke image prompt (Vaibhav, 28 Dec 22:48) ----------
export interface GeminiResearchPromptInput {
  idea: string
  topic?: string
  sceneTitle: string
  voiceLine: string
  visual?: string
  character: { name: string; look: string; lookEn?: string }
  aspect: '9:16' | '16:9'
  cachedResearchNotes?: string
}
export interface GeminiResearchPromptResult {
  researchNotes: string
  imagePrompt: string
  grounded: boolean
}

/**
 * Pehle topic ki research (Google Search grounding), phir script ki
 * asal line ke hisaab se English image prompt. Research notes cache
 * se aayein to search dobara nahi lagta, prompt phir bhi scene ka
 * alag banta hai. Fail = null, caller script-fallback chalega.
 */
export async function geminiResearchImagePrompt(
  input: GeminiResearchPromptInput,
): Promise<GeminiResearchPromptResult | null> {
  if (!geminiScriptEnabled()) return null
  const model = process.env.GEMINI_TEXT_MODEL?.trim() || 'gemini-2.5-flash'
  const look = input.character.lookEn || input.character.look
  const system =
    'You are Mugtee, an AI film director. First research the topic with ' +
    'Google Search so visual facts are correct: place, era, clothing, ' +
    'objects, symbols, colours. Then write ONE English image-generation ' +
    'prompt that shows the exact moment of the spoken script line. ' +
    'The locked character must appear exactly as described — same ' +
    'gender, age, face, hairstyle and outfit. Never change the ' +
    'character gender or count. No text, no watermark, no captions ' +
    'in the image. Reply with JSON only.'
  const user = [
    `Idea/topic: ${input.idea}`,
    input.topic ? `Topic: ${input.topic}` : '',
    input.cachedResearchNotes
      ? `Research notes already verified (use these, do not search again): ${input.cachedResearchNotes}`
      : 'Research this topic now with Google Search and summarise the visual facts in researchNotes (place, era, clothing, key objects, symbols).',
    `Locked character (never change): ${input.character.name} — ${look}`,
    `Scene title: ${input.sceneTitle}`,
    `Spoken script line (image must show THIS moment): ${input.voiceLine}`,
    input.visual ? `Planned visual/action: ${input.visual}` : '',
    `Aspect: ${input.aspect === '9:16' ? 'vertical' : 'landscape'}`,
    'imagePrompt: English, 40-60 words only (image model limit), character first, exact action, expression, props and setting from the script line and research, medium shot waist up facing camera, identical face and outfit every scene, no text no watermark.',
    'JSON only: {"researchNotes":"...","imagePrompt":"..."}',
  ].filter(Boolean).join('\n')
  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: { temperature: 0.4 },
  }
  let grounded = false
  let json: any = null
  if (!input.cachedResearchNotes) {
    json = await geminiCall(model, { ...body, tools: [{ google_search: {} }] }, 60000)
    grounded = Boolean(json)
  }
  if (!json) json = await geminiCall(model, body, 60000)
  const text = partsOf(json).map((p) => p?.text).filter(Boolean).join('')
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) return null
  let parsed: any
  try { parsed = JSON.parse(m[0]) } catch { return null }
  const imagePrompt = String(parsed?.imagePrompt || '').trim()
  const researchNotes = String(parsed?.researchNotes || '').trim().slice(0, 1200)
  if (imagePrompt.length < 60 || imagePrompt.length > 900) return null
  if (/[\u0900-\u097F]/.test(imagePrompt)) return null
  return { researchNotes, imagePrompt, grounded: grounded || Boolean(input.cachedResearchNotes) }
}

// ---------- 5. Character lock vision QC (Vaibhav, 28 Dec raat) ----------
// Krishna-Arjun ki jagah do ladkiyan ban gayi thi. Bani image ko
// Gemini vision se jaancho: ginti, gender, pehchan ke chinh. Galat
// ho to caller reject karke dobara banayega — galat character user
// ko dikhega hi nahi.
export interface CharacterQcResult {
  pass: boolean
  reason: string
  peopleSeen: number | null
}

export async function geminiCheckCharacterImage(
  image: Buffer,
  character: { name: string; look: string; lookEn?: string },
  sceneLine: string,
): Promise<CharacterQcResult | null> {
  if (!geminiScriptEnabled() || image.length < 5000) return null
  const model = process.env.GEMINI_TEXT_MODEL?.trim() || 'gemini-2.5-flash'
  const mime = image[0] === 0x89 ? 'image/png'
    : image.toString('ascii', 0, 4) === 'RIFF' ? 'image/webp' : 'image/jpeg'
  const look = character.lookEn || character.look
  const prompt =
    'You are a strict character-lock QC checker for an AI video storyboard. ' +
    `Expected locked character: ${character.name} — ${look}. ` +
    `Scene script line: ${sceneLine.slice(0, 200)}. ` +
    'Look at the image and check: (1) number of people matches the expected character, ' +
    '(2) gender and age match exactly (adult men must be men, never women or girls; ' +
    'a baby must be a baby; a woman must be a woman), ' +
    '(3) identity signs match (skin colour, crown, clothing, props like bow or flute), ' +
    '(4) each person has exactly one head and one face, no duplicates, no extra person, ' +
    '(5) era and setting match: for Krishna/Arjuna/Hanuman the clothes must be ancient Indian ' +
    '(dhoti, pitambar, ancient armour) — modern armour, sci-fi suit, leather jacket or modern ' +
    'clothes means pass=false; Krishna must have blue skin, peacock feather crown and yellow ' +
    'pitambar, Arjuna must be an adult man holding a bow. ' +
    'Be strict: if the wrong character, wrong gender, wrong count or wrong era is shown, pass=false. ' +
    'Reply JSON only: {"pass":true|false,"peopleSeen":number,"reason":"short English reason"}'
  const json = await geminiCall(model, {
    contents: [{
      role: 'user',
      parts: [
        { text: prompt },
        { inlineData: { mimeType: mime, data: image.toString('base64') } },
      ],
    }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json' },
  }, 60000)
  const text = partsOf(json).map((p) => p?.text).filter(Boolean).join('')
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) return null
  let parsed: any
  try { parsed = JSON.parse(m[0]) } catch { return null }
  if (typeof parsed?.pass !== 'boolean') return null
  return {
    pass: parsed.pass,
    reason: String(parsed.reason || '').slice(0, 200),
    peopleSeen: Number.isFinite(Number(parsed.peopleSeen)) ? Number(parsed.peopleSeen) : null,
  }
}

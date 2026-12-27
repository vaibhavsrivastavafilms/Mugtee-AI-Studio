// Awaaz chunav ke shudh helper — server aur test dono ke liye.
// (server-only file test mein import nahi hoti, isliye ye alag hai.)

export type VoiceProviderChoice = 'opensource' | 'elevenlabs' | 'gemini'

export interface VoiceConfigInput {
  /** User ki apni ElevenLabs key (BYOK) — save nahi hoti. */
  elevenLabsApiKey?: string
  elevenLabsVoiceId?: string
  /** User ka apna open-source TTS server (https, OpenAI-compatible). */
  openSourceUrl?: string
  openSourceApiKey?: string
  openSourceModel?: string
  openSourceVoice?: string
}

export function parseVoiceProvider(v: unknown): VoiceProviderChoice {
  // Purana 'voicestudio' naam bhi open-source hi hai.
  return v === 'elevenlabs' ? 'elevenlabs' : v === 'gemini' ? 'gemini' : 'opensource'
}

/** Request body se BYOK config — lambai band, baaki phenk do. */
export function parseVoiceConfig(v: any): VoiceConfigInput {
  const str = (x: any, n: number) => typeof x === 'string' && x.trim() ? x.slice(0, n) : undefined
  return {
    elevenLabsApiKey: str(v?.elevenLabsApiKey, 200),
    elevenLabsVoiceId: str(v?.elevenLabsVoiceId, 64),
    openSourceUrl: str(v?.openSourceUrl, 300),
    openSourceApiKey: str(v?.openSourceApiKey, 200),
    openSourceModel: str(v?.openSourceModel, 80),
    openSourceVoice: str(v?.openSourceVoice, 80),
  }
}

// SSRF rok: sirf https, private/local/metadata address band.
export function isSafePublicHttpsUrl(raw: string): URL | null {
  let u: URL
  try { u = new URL(raw.trim()) } catch { return null }
  if (u.protocol !== 'https:') return null
  const host = u.hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return null
  if (host === 'metadata.google.internal') return null
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])]
    if (a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) || (a === 169 && b === 254) || a >= 224) return null
  }
  if (host.includes(':')) return null // IPv6 literal band
  if (u.username || u.password) return null
  return u
}

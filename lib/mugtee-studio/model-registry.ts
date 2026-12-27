// MITO-class model registry — Vaibhav 28 Dec 2026:
// "Mito ai ki jitni bhi hai link kar do api"
//
// Sachchai wala design: MITO/Safafy sab model khareedte nahi, API
// pay-per-use chalate hain. Mugtee mein bhi wahi: har model yahan
// registered hai, par chalu sirf tab hoga jab (1) us provider ki key
// Vercel server env mein Sensitive lagi ho, aur (2)
// PAID_ANIMATION_API_ENABLED=1 ho. Key na ho to model "key-nahi"
// dikhega aur koi call/paisa nahi lagega. Key ki value kabhi is
// file, health, UI ya chat mein nahi aati — sirf hai/nahi.
//
// Har model ka apna env naam hai, taaki ek-ek karke key lagti jaye
// aur model apne aap chalu hota jaye, code dobara chhune bina.

export type ModelKind = 'video' | 'image' | 'audio' | 'avatar'

export interface MugteeModel {
  /** Director/API mein bhejne wala id, jaise { model: 'kling' } */
  id: string
  label: string
  kind: ModelKind
  provider: string
  /** Server env key ke naam (pehla jo mile wahi chalega). */
  envKeys: string[]
  /** Endpoint override env naam; khaali ho to defaultEndpoint. */
  envUrl?: string
  /** Provider ka default API endpoint (generic adapter contract). */
  defaultEndpoint?: string
  /** Native client pehle se repo mein hai to uska naam. */
  nativeClient?: string
  /** Andaz kharcha — asal daam provider page se pakka karke hi OK. */
  costNote: string
}

export const MUGTEE_MODELS: MugteeModel[] = [
  // ---- Video (MITO ke 26 video model wali class) ----
  { id: 'wan', label: 'Wan 2.2', kind: 'video', provider: 'Alibaba DashScope',
    envKeys: ['WAN_API_KEY', 'WAN_VIDEO_API_KEY', 'DASHSCOPE_API_KEY'],
    nativeClient: 'lib/video-providers/wan-video-client.ts',
    costNote: '720p ~$0.036/sec, 35 sec video ~₹117' },
  { id: 'seedance', label: 'Seedance', kind: 'video', provider: 'ByteDance',
    envKeys: ['SEEDANCE_API_KEY'], envUrl: 'SEEDANCE_API_BASE',
    nativeClient: 'lib/video-providers/seedance-client.ts',
    costNote: 'Flash class ~₹284/video (costing 27 Dec)' },
  { id: 'kling', label: 'Kling', kind: 'video', provider: 'Kuaishou',
    envKeys: ['KLING_API_KEY'], envUrl: 'KLING_API_URL',
    defaultEndpoint: 'https://api.klingai.com/v1/videos/image2video',
    costNote: '~₹117/video (costing 27 Dec)' },
  { id: 'veo', label: 'Veo', kind: 'video', provider: 'Google',
    envKeys: ['VEO_API_KEY', 'GEMINI_API_KEY'], envUrl: 'VEO_API_URL',
    costNote: 'Lite ~₹139/video, Standard ~₹1,114/video' },
  { id: 'runway', label: 'Runway Gen-4', kind: 'video', provider: 'Runway',
    envKeys: ['RUNWAY_API_KEY', 'RUNWAYML_API_SECRET'],
    nativeClient: 'lib/ai/runway-video.ts',
    costNote: 'pay-per-use, daam provider se pakka karo' },
  { id: 'luma', label: 'Luma Dream Machine', kind: 'video', provider: 'Luma',
    envKeys: ['LUMA_API_KEY'], envUrl: 'LUMA_API_URL',
    defaultEndpoint: 'https://api.lumalabs.ai/dream-machine/v1/generations',
    costNote: 'pay-per-use' },
  { id: 'pika', label: 'Pika', kind: 'video', provider: 'Pika Labs',
    envKeys: ['PIKA_API_KEY'], envUrl: 'PIKA_API_URL',
    costNote: 'pay-per-use' },
  { id: 'hailuo', label: 'Hailuo (MiniMax)', kind: 'video', provider: 'MiniMax',
    envKeys: ['MINIMAX_API_KEY', 'HAILUO_API_KEY'], envUrl: 'HAILUO_API_URL',
    costNote: 'pay-per-use' },
  { id: 'happywan', label: 'HappyWan', kind: 'video', provider: 'HappyWan',
    envKeys: ['HAPPYWAN_API_KEY'], envUrl: 'HAPPYWAN_API_URL',
    costNote: 'Standard ~₹38/5-sec clip, membership chahiye' },
  { id: 'higgsfield', label: 'Higgsfield', kind: 'video', provider: 'Higgsfield',
    envKeys: ['HIGGSFIELD_API_KEY'], envUrl: 'HIGGSFIELD_API_URL',
    costNote: 'Lite plan credit se, har generation pehle OK' },

  // ---- Image (MITO ke 23 image model wali class) ----
  { id: 'nano-banana-pro', label: 'Nano Banana Pro', kind: 'image', provider: 'Google',
    envKeys: ['GEMINI_API_KEY', 'NANO_BANANA_API_KEY'], envUrl: 'NANO_BANANA_API_URL',
    nativeClient: 'lib/mugtee-studio/gemini.server.ts (gemini-2.5-flash-image)',
    costNote: 'Storyboard fallback default; GEMINI_IMAGE_ENABLED=1 par pehle chalegi, paid-tier ~$0.039/image' },
  { id: 'flux', label: 'FLUX', kind: 'image', provider: 'Black Forest Labs',
    envKeys: ['FLUX_API_KEY', 'BFL_API_KEY'], envUrl: 'FLUX_API_URL',
    nativeClient: 'lib/image-providers/fluxapi.ts + HF free route',
    costNote: 'HF/Pollinations free route abhi chal raha hai' },
  { id: 'gpt-image', label: 'GPT Image', kind: 'image', provider: 'OpenAI',
    envKeys: ['OPENAI_API_KEY'], envUrl: 'GPT_IMAGE_API_URL',
    costNote: 'medium ~₹4/image (costing 27 Dec)' },
  { id: 'seedream', label: 'Seedream', kind: 'image', provider: 'ByteDance',
    envKeys: ['SEEDREAM_API_KEY'], envUrl: 'SEEDREAM_API_URL',
    costNote: 'pay-per-use' },
  { id: 'ideogram', label: 'Ideogram', kind: 'image', provider: 'Ideogram',
    envKeys: ['IDEOGRAM_API_KEY'], envUrl: 'IDEOGRAM_API_URL',
    costNote: 'pay-per-use' },

  // ---- Audio (MITO ke 11 audio model wali class) ----
  { id: 'gemini-voice', label: 'Gemini Voice', kind: 'audio', provider: 'Google',
    envKeys: ['GEMINI_API_KEY'],
    nativeClient: 'lib/mugtee-studio/gemini.server.ts (gemini-2.5-flash-preview-tts)',
    costNote: 'Free-tier friendly; Director awaaz option + free fallback' },
  { id: 'elevenlabs', label: 'ElevenLabs Voice', kind: 'audio', provider: 'ElevenLabs',
    envKeys: ['ELEVENLABS_API_KEY'],
    nativeClient: 'lib/ai/elevenlabs.ts',
    costNote: 'Flash ~₹1.67/video; Free account par commercial licence nahi' },
  { id: 'lyria', label: 'Lyria Music', kind: 'audio', provider: 'Google',
    envKeys: ['LYRIA_API_KEY', 'GEMINI_API_KEY'], envUrl: 'LYRIA_API_URL',
    costNote: 'pay-per-use' },
  { id: 'suno', label: 'Suno Music', kind: 'audio', provider: 'Suno',
    envKeys: ['SUNO_API_KEY'], envUrl: 'SUNO_API_URL',
    costNote: 'personal account licence paid kaam ke liye sahi nahi' },

  // ---- Avatar (MITO ke 4 avatar model wali class) ----
  { id: 'heygen', label: 'HeyGen Avatar', kind: 'avatar', provider: 'HeyGen',
    envKeys: ['HEYGEN_API_KEY'], envUrl: 'HEYGEN_API_URL',
    defaultEndpoint: 'https://api.heygen.com/v2/video/generate',
    costNote: 'pay-per-use' },
]

export function findModel(id: string | undefined | null): MugteeModel | null {
  if (!id) return null
  const wanted = id.trim().toLowerCase()
  return MUGTEE_MODELS.find((m) => m.id === wanted) || null
}

/** Key lagi hai ya nahi — value kabhi bahar nahi jaati. */
export function modelKeyPresent(
  model: MugteeModel,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return model.envKeys.some((name) => Boolean(env[name]?.trim()))
}

export interface ModelStatus {
  id: string
  label: string
  kind: ModelKind
  /** 'configured' = key lagi hai; 'key-nahi' = registered, key baaki */
  status: 'configured' | 'key-nahi'
}

export function modelStatuses(
  env: Record<string, string | undefined> = process.env,
): ModelStatus[] {
  return MUGTEE_MODELS.map((m) => ({
    id: m.id,
    label: m.label,
    kind: m.kind,
    status: modelKeyPresent(m, env) ? 'configured' : 'key-nahi',
  }))
}

import 'server-only'

// Animated scene render adapter — free routes pehle, env se configure.
// Bina env ke ye null deta hai aur caller caption-motion fallback chalata hai,
// site kabhi nahi tootegi.
//
// Env contract (docs/ANIMATED-RENDER.md):
//   STORYBOARD_IMAGE_API_URL  POST {prompt, aspect} -> {imageUrl} ya {imageBase64}
//                             (Flow storyboard jaisi free image service ka bridge)
//   WAN_API_URL               POST {prompt, imageUrl, imageBase64, durationSec,
//                             aspect, characterLock} -> {videoUrl} ya {videoBase64}
//                             (Wan / HF Space image-to-video ka bridge endpoint)
//   WAN_API_TOKEN             optional Bearer token (HF token waghera)
//   ANIMATED_RENDER_TIMEOUT_MS per-scene timeout, default 120000
//
// Character Lock prompt har scene mein jaata hai — character har frame same.

export interface AnimatedSceneInput {
  title: string
  voiceLine: string
  visual?: string
  imagePrompt?: string
  durationSec: number
  aspect: '9:16' | '16:9'
  character: { name: string; look: string; voice?: string }
}

export function animatedRenderConfigured(): boolean {
  return Boolean(process.env.WAN_API_URL)
}

export function buildScenePrompt(s: AnimatedSceneInput): string {
  const lock = `CHARACTER LOCK: ${s.character.name}, ${s.character.look}. Same face, same clothes, same character in every frame, never changes.`
  const base = s.imagePrompt || s.visual || s.title
  return [
    lock,
    base,
    `Animate this scene: full-body natural motion, real environment, camera moves slowly, ${s.aspect} vertical composition, cinematic light, no text, no watermark, no logo.`,
    s.voiceLine ? `Mood of the moment: ${s.voiceLine}` : '',
  ].filter(Boolean).join(' ')
}

async function postJson(url: string, payload: unknown, timeoutMs: number): Promise<any> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.WAN_API_TOKEN ? { Authorization: `Bearer ${process.env.WAN_API_TOKEN}` } : {}),
      },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    })
    if (!r.ok) throw new Error(`animated api ${r.status}`)
    return await r.json()
  } finally {
    clearTimeout(t)
  }
}

async function fetchBytes(url: string, timeoutMs: number): Promise<Buffer> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await fetch(url, { signal: ctrl.signal })
    if (!r.ok) throw new Error(`download ${r.status}`)
    return Buffer.from(await r.arrayBuffer())
  } finally {
    clearTimeout(t)
  }
}

// Ek scene ka animated MP4 bytes, ya null (env nahi / fail) -> fallback.
export async function renderAnimatedScene(s: AnimatedSceneInput): Promise<Buffer | null> {
  const wanUrl = process.env.WAN_API_URL
  if (!wanUrl) return null
  const timeoutMs = Math.max(10000, Number(process.env.ANIMATED_RENDER_TIMEOUT_MS) || 120000)
  const prompt = buildScenePrompt(s)
  try {
    let imageUrl: string | undefined
    let imageBase64: string | undefined
    const imgUrl = process.env.STORYBOARD_IMAGE_API_URL
    if (imgUrl) {
      const img = await postJson(imgUrl, { prompt, aspect: s.aspect }, timeoutMs)
      imageUrl = img?.imageUrl || img?.url
      imageBase64 = img?.imageBase64
    }
    const out = await postJson(wanUrl, {
      prompt,
      imageUrl,
      imageBase64,
      durationSec: s.durationSec,
      aspect: s.aspect,
      characterLock: `${s.character.name}: ${s.character.look}`,
    }, timeoutMs)
    if (out?.videoBase64) return Buffer.from(String(out.videoBase64), 'base64')
    const videoUrl = out?.videoUrl || out?.url
    if (videoUrl) return await fetchBytes(String(videoUrl), timeoutMs)
    return null
  } catch {
    return null // ek scene fail = us scene ka caption fallback, poora render nahi rukta
  }
}

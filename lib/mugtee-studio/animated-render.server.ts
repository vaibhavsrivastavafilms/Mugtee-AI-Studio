import 'server-only'
import { animateWithWan, wanBridgeEnabled } from './wan-hf-bridge.server'

// Animated scene render — mugtee.in khud banata hai, caption-motion nahi:
//   1. Storyboard image: free Pollinations route (bina key), ya
//      STORYBOARD_IMAGE_API_URL bridge agar env mein ho.
//   2. Animation: free Wan HF Spaces bridge (wan-hf-bridge.server.ts),
//      ya WAN_API_URL custom bridge agar env mein ho.
// Character Lock prompt har scene mein jaata hai — character har frame same.
// Scene fail ho to caller us scene ka caption fallback chalata hai aur
// reason user ko saaf dikhta hai, jhootha animated nahi bolte.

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
  return Boolean(process.env.WAN_API_URL) || wanBridgeEnabled()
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

async function fetchT(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: ctrl.signal })
  } finally {
    clearTimeout(t)
  }
}

// Storyboard image bytes — pehle custom bridge, warna free Pollinations.
export async function storyboardImage(prompt: string, aspect: '9:16' | '16:9'): Promise<Buffer | null> {
  const bridge = process.env.STORYBOARD_IMAGE_API_URL?.trim()
  try {
    if (bridge) {
      const r = await fetchT(bridge, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspect }),
      }, 90000)
      if (!r.ok) return null
      const j = await r.json() as any
      if (j?.imageBase64) return Buffer.from(String(j.imageBase64), 'base64')
      const url = j?.imageUrl || j?.url
      if (url) {
        const img = await fetchT(String(url), {}, 60000)
        if (img.ok) return Buffer.from(await img.arrayBuffer())
      }
      return null
    }
    const [w, h] = aspect === '9:16' ? [720, 1280] : [1280, 720]
    const seed = Math.floor(Math.random() * 100000)
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.slice(0, 900))}?width=${w}&height=${h}&nologo=true&seed=${seed}`
    const r = await fetchT(url, {}, 90000)
    if (!r.ok) return null
    const buf = Buffer.from(await r.arrayBuffer())
    return buf.length > 5000 ? buf : null
  } catch {
    return null
  }
}

export interface AnimatedResult { buffer: Buffer | null; reason: string }

// Ek scene ka animated MP4 bytes + sachchai wala reason.
export async function renderAnimatedSceneDetailed(s: AnimatedSceneInput): Promise<AnimatedResult> {
  const timeoutMs = Math.max(30000, Number(process.env.ANIMATED_RENDER_TIMEOUT_MS) || 240000)
  const prompt = buildScenePrompt(s)
  const image = await storyboardImage(prompt, s.aspect)
  if (!image) return { buffer: null, reason: 'storyboard image nahi bani (free image route down)' }

  const custom = process.env.WAN_API_URL?.trim()
  if (custom) {
    try {
      const r = await fetchT(custom, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.WAN_API_TOKEN ? { Authorization: `Bearer ${process.env.WAN_API_TOKEN}` } : {}),
        },
        body: JSON.stringify({
          prompt, imageBase64: image.toString('base64'),
          durationSec: s.durationSec, aspect: s.aspect,
          characterLock: `${s.character.name}: ${s.character.look}`,
        }),
      }, timeoutMs)
      if (!r.ok) return { buffer: null, reason: `custom Wan bridge ${r.status}` }
      const out = await r.json() as any
      if (out?.videoBase64) return { buffer: Buffer.from(String(out.videoBase64), 'base64'), reason: 'animated: custom bridge' }
      const videoUrl = out?.videoUrl || out?.url
      if (videoUrl) {
        const dl = await fetchT(String(videoUrl), {}, 120000)
        if (dl.ok) return { buffer: Buffer.from(await dl.arrayBuffer()), reason: 'animated: custom bridge' }
      }
      return { buffer: null, reason: 'custom Wan bridge se video nahi mila' }
    } catch (e: any) {
      return { buffer: null, reason: 'custom Wan bridge fail: ' + String(e?.message || e).slice(0, 120) }
    }
  }

  return animateWithWan(image, prompt, s.durationSec, timeoutMs)
}

export async function renderAnimatedScene(s: AnimatedSceneInput): Promise<Buffer | null> {
  return (await renderAnimatedSceneDetailed(s)).buffer
}

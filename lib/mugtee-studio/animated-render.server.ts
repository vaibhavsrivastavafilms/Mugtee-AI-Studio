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
  character: { name: string; look: string; voice?: string; lookEn?: string }
}

export function animatedRenderConfigured(): boolean {
  return Boolean(process.env.WAN_API_URL) || wanBridgeEnabled()
}

export function buildScenePrompt(s: AnimatedSceneInput): string {
  // Chhota English prompt, character pehle. Lamba Hinglish prompt free
  // image model ko bhatka deta tha — Krishna ki jagah billi superhero
  // ban gaya tha (live test 27 Dec). Voice line prompt mein nahi jaati.
  if (s.imagePrompt) return s.imagePrompt.slice(0, 420)
  const look = s.character.lookEn || s.character.name
  return `3D Pixar animation still, ${look}, ${s.aspect === '9:16' ? 'vertical' : 'landscape'} composition, cinematic light, same character face and clothes, no text, no watermark`.slice(0, 420)
}

// Character seed fix: har scene wahi seed, taaki chehra/kapde na badlein.
export function characterSeed(name: string): number {
  let h = 2166136261
  for (let i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0) % 100000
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

// Storyboard image bytes — route chain, ek down ho to doosra free route:
//   1. STORYBOARD_IMAGE_API_URL bridge (env ho to)
//   2. Pollinations flux free (referrer ke saath, 402/429 retry)
//   3. HuggingFace Inference FLUX.1-schnell (HF_TOKEN env ho to, free quota)
//   4. Pollinations dobara, chhota prompt + doosra seed
// Sab fail = null, caller saaf error dega — gradient final kabhi nahi.
export interface StoryboardResult { buffer: Buffer; route: string }

function validImage(buf: Buffer): boolean {
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8
  const isPng = buf[0] === 0x89 && buf[1] === 0x50
  return buf.length > 5000 && (isJpeg || isPng)
}

async function pollinations(prompt: string, aspect: '9:16' | '16:9', seed: number, retries: number): Promise<Buffer | null> {
  // Pollinations classic free route: 768x768 area seema, 1 image har
  // ~45 sec per network. Bada size/nologo bhejoge to 402 FREE_LIMIT
  // milta hai — isliye chhota size, bina nologo, referrer mugtee.in.
  const [w, h] = aspect === '9:16' ? [432, 768] : [768, 432]
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.slice(0, 420))}?width=${w}&height=${h}&seed=${seed}&model=flux&referrer=mugtee.in`
  for (let attempt = 0; attempt <= retries; attempt++) {
    const r = await fetchT(url, {}, 90000).catch(() => null)
    if (!r) return null
    if (r.ok) {
      const buf = Buffer.from(await r.arrayBuffer())
      return validImage(buf) ? buf : null
    }
    if ((r.status === 402 || r.status === 429 || r.status === 503) && attempt < retries) {
      const retryAfter = Math.min(45, Math.max(5, Number(r.headers.get('retry-after')) || 20))
      await new Promise((res) => setTimeout(res, retryAfter * 1000))
      continue
    }
    return null
  }
  return null
}

async function hfInference(prompt: string, aspect: '9:16' | '16:9', seed: number): Promise<Buffer | null> {
  const token = process.env.HF_TOKEN?.trim()
  if (!token) return null
  const [w, h] = aspect === '9:16' ? [576, 1024] : [1024, 576]
  const r = await fetchT('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ inputs: prompt.slice(0, 420), parameters: { width: w, height: h, seed } }),
  }, 120000).catch(() => null)
  if (!r || !r.ok) return null
  const buf = Buffer.from(await r.arrayBuffer())
  return validImage(buf) ? buf : null
}

// HuggingFace Space (Gradio) text-to-image — Pollinations down ho to
// ye free route. HF_TOKEN ho to ZeroGPU quota zyada milta hai.
async function hfSpaceImage(prompt: string, aspect: '9:16' | '16:9', seed: number): Promise<Buffer | null> {
  const hosts = (process.env.IMAGE_HF_SPACES || 'https://black-forest-labs-flux-1-schnell.hf.space')
    .split(',').map(x => x.trim().replace(/\/$/, '')).filter(Boolean)
  const token = process.env.HF_TOKEN?.trim()
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {}
  const [w, h] = aspect === '9:16' ? [576, 1024] : [1024, 576]
  for (const host of hosts) {
    try {
      const infoRes = await fetchT(`${host}/gradio_api/info`, { headers }, 30000).catch(() => null)
      if (!infoRes?.ok) continue
      const info = await infoRes.json() as any
      let fn = ''; let ep: any = null
      for (const [name, e] of Object.entries<any>(info.named_endpoints || {})) {
        if (e.parameters?.some((x: any) => /prompt/i.test(x.label)) &&
            e.returns?.some((x: any) => x.component === 'Image')) { fn = name.replace(/^\//, ''); ep = e; break }
      }
      if (!ep) continue
      const data = ep.parameters.map((x: any) => {
        if (/prompt/i.test(x.label)) return prompt.slice(0, 420)
        if (/^seed$/i.test(x.label)) return seed
        if (/random/i.test(x.label)) return false
        if (/width/i.test(x.label)) return w
        if (/height/i.test(x.label)) return h
        return x.parameter_default ?? null
      })
      const call = await fetchT(`${host}/gradio_api/call/${fn}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ data }),
      }, 60000).catch(() => null)
      if (!call?.ok) continue
      const { event_id } = await call.json() as any
      if (!event_id) continue
      const sse = await fetchT(`${host}/gradio_api/call/${fn}/${event_id}`,
        { headers: { Accept: 'text/event-stream', ...headers } }, 180000).catch(() => null)
      if (!sse?.ok || !sse.body) continue
      const text = await sse.text()
      let result: any = null
      for (const block of text.split('\n\n')) {
        if (block.includes('event: complete')) {
          const line = block.split('\n').find(l => l.startsWith('data:'))
          if (line) { try { result = JSON.parse(line.slice(5).trim()) } catch { /* ignore */ } }
        }
      }
      const img = (Array.isArray(result) ? result : []).find((o: any) => o && typeof o === 'object' && (o.url || o.path))
      if (!img) continue
      const dl = await fetchT(String(img.url || `${host}/gradio_api/file=${img.path}`), { headers }, 120000).catch(() => null)
      if (!dl?.ok) continue
      const buf = Buffer.from(await dl.arrayBuffer())
      if (validImage(buf)) return buf
    } catch { /* agla host */ }
  }
  return null
}

export async function storyboardImage(prompt: string, aspect: '9:16' | '16:9', seedIn?: number): Promise<StoryboardResult | null> {
  const seed = seedIn ?? Math.floor(Math.random() * 100000)
  const bridge = process.env.STORYBOARD_IMAGE_API_URL?.trim()
  try {
    if (bridge) {
      const r = await fetchT(bridge, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspect }),
      }, 90000).catch(() => null)
      if (r?.ok) {
        const j = await r.json().catch(() => null) as any
        if (j?.imageBase64) { const b = Buffer.from(String(j.imageBase64), 'base64'); if (validImage(b)) return { buffer: b, route: 'bridge' } }
        const url = j?.imageUrl || j?.url
        if (url) {
          const img = await fetchT(String(url), {}, 60000).catch(() => null)
          if (img?.ok) { const b = Buffer.from(await img.arrayBuffer()); if (validImage(b)) return { buffer: b, route: 'bridge' } }
        }
      }
    }
    const pol = await pollinations(prompt, aspect, seed, 1)
    if (pol) return { buffer: pol, route: 'pollinations' }
    const hf = await hfInference(prompt, aspect, seed)
    if (hf) return { buffer: hf, route: 'hf-flux' }
    const space = await hfSpaceImage(prompt, aspect, seed)
    if (space) return { buffer: space, route: 'hf-space-flux' }
    const pol2 = await pollinations(prompt.slice(0, 220), aspect, seed + 7, 1)
    if (pol2) return { buffer: pol2, route: 'pollinations-retry' }
    return null
  } catch {
    return null
  }
}

export interface AnimatedResult { buffer: Buffer | null; reason: string; storyboard: Buffer | null; imageRoute: string }

// Ek scene ka animated MP4 bytes + sachchai wala reason.
export async function renderAnimatedSceneDetailed(s: AnimatedSceneInput): Promise<AnimatedResult> {
  const timeoutMs = Math.max(30000, Number(process.env.ANIMATED_RENDER_TIMEOUT_MS) || 240000)
  const prompt = buildScenePrompt(s)
  const img = await storyboardImage(prompt, s.aspect, characterSeed(s.character.name))
  if (!img) return { buffer: null, reason: 'storyboard image nahi bani (sab free image route down)', storyboard: null, imageRoute: 'none' }
  const image = img.buffer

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
      if (!r.ok) return { buffer: null, reason: `custom Wan bridge ${r.status}`, storyboard: image, imageRoute: img.route }
      const out = await r.json() as any
      if (out?.videoBase64) return { buffer: Buffer.from(String(out.videoBase64), 'base64'), reason: 'animated: custom bridge', storyboard: image, imageRoute: img.route }
      const videoUrl = out?.videoUrl || out?.url
      if (videoUrl) {
        const dl = await fetchT(String(videoUrl), {}, 120000)
        if (dl.ok) return { buffer: Buffer.from(await dl.arrayBuffer()), reason: 'animated: custom bridge', storyboard: image, imageRoute: img.route }
      }
      return { buffer: null, reason: 'custom Wan bridge se video nahi mila', storyboard: image, imageRoute: img.route }
    } catch (e: any) {
      return { buffer: null, reason: 'custom Wan bridge fail: ' + String(e?.message || e).slice(0, 120), storyboard: image, imageRoute: img.route }
    }
  }

  const wan = await animateWithWan(image, prompt, s.durationSec, timeoutMs)
  return { ...wan, storyboard: image, imageRoute: img.route }
}

export async function renderAnimatedScene(s: AnimatedSceneInput): Promise<Buffer | null> {
  return (await renderAnimatedSceneDetailed(s)).buffer
}

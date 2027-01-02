import 'server-only'
import { animateWithWan, wanBridgeEnabled } from './wan-hf-bridge.server'
import { generateWanSceneVideo, hasWanVideoApiKey } from '@/lib/video-providers/wan-video-client'
import {
  generateHappyWanSceneVideo, happyWanConfigured, happyWanSelected,
} from './happywan.server'
import { animateWithModel, anyVideoModelConfigured } from './model-adapters.server'
import type { RenderMode } from './render-plan'
import { qcImagePrompt, qcAnimationPrompt, fitPrompt420, QC_NEGATIVE_PROMPT } from './prompt-qc'
import { geminiImage, geminiImageFirst } from './gemini.server'
import { applyVideoTypeStyle, videoTypeById } from './video-types'
import { generateWithCharacterLock } from './character-lock.server'
import { generateOpenAiStoryboardImage, hasOpenAiImageKey } from '@/lib/image-providers/openai'

// Animated scene render — mugtee.in khud banata hai, caption-motion nahi:
//   1. Storyboard image: free Pollinations route (bina key), ya
//      STORYBOARD_IMAGE_API_URL bridge agar env mein ho.
//   2. Render plan (27 Dec 2026): Free = storyboard-motion, paid API
//      kabhi nahi. Creator ₹499 / Studio = credit se animation —
//      pehle paid API adapter (sirf PAID_ANIMATION_API_ENABLED=1 aur
//      secure server env key ho tab, warna paisa zero), warna free
//      Wan HF Spaces bridge (quota).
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
  /** Free par hamesha storyboard-motion; animation sirf paid plan par. */
  mode?: RenderMode
  /** MITO-class model id (model-registry.ts) — jaise 'kling', 'veo'.
   *  Na bhejo to MUGTEE_DEFAULT_VIDEO_MODEL env, woh bhi na ho to
   *  purana raasta (Wan native / generic / free Wan quota). */
  modelId?: string
  /** Free plan par false — paid API kabhi nahi, sirf free Wan HF. */
  allowPaidApi?: boolean
  /** User ki upload ki hui character image (Vaibhav, 28 Dec 2026):
   *  ho to storyboard tasveer yahi hogi aur Wan image-to-video isi
   *  se chalega — har scene wahi character. Sirf is render ke liye,
   *  server save/share nahi karta. */
  characterImage?: Buffer
  /** User ki OK ki hui storyboard image (Vaibhav niyam, 28 Dec 2026):
   *  video isi image se banega, dobara generation nahi — jo dikha
   *  wahi video mein aayega. */
  storyboardImage?: Buffer
  /** Chuni quality — 1080 par badi storyboard tasveer aur paid
   *  Wan se asal 1080 native maanga jata hai. */
  quality?: 360 | 720 | 1080
  /** User ka chuna video type — style prompt isi se lagega. */
  videoType?: string
}

/** Paid animation API taiyaar hai kya — key kabhi bahar nahi dikhti.
 *  Wan native (DashScope): WAN_API_KEY / WAN_VIDEO_API_KEY /
 *  DASHSCOPE_API_KEY server env mein ho to URL ki zaroorat nahi,
 *  default dashscope-intl endpoint chalega. Generic adapter ke liye
 *  ANIMATION_API_URL + ANIMATION_API_KEY chahiye. */
export function paidAnimationApiStatus(): 'band' | 'key-nahi' | 'configured' {
  if (process.env.PAID_ANIMATION_API_ENABLED !== '1') return 'band'
  // HappyWan chuna ho to usi ki key/URL pakki honi chahiye — doosre
  // provider ki key se HappyWan configured nahi bolenge.
  if (happyWanSelected()) return happyWanConfigured() ? 'configured' : 'key-nahi'
  if (hasWanVideoApiKey()) return 'configured'
  if (anyVideoModelConfigured()) return 'configured'
  const url = process.env.ANIMATION_API_URL?.trim() || process.env.WAN_API_URL?.trim()
  const key = process.env.ANIMATION_API_KEY?.trim() || process.env.WAN_API_TOKEN?.trim()
  return url && key ? 'configured' : 'key-nahi'
}

export function animatedRenderConfigured(): boolean {
  return paidAnimationApiStatus() === 'configured' || wanBridgeEnabled()
}

export function buildScenePrompt(s: AnimatedSceneInput): string {
  // Prompt QC (Vaibhav lock 28 Dec): generation se pehle har prompt
  // jaancha aur sudhara jaata hai — ginti pakki (exactly two people),
  // ek sar ek chehra (Shlok 79 do-sar galti), framing wahi, pehchan
  // kabhi nahi kat-ti. QC pass prompt hi generation mein jaata hai.
  const look = s.character.lookEn || s.character.name
  const raw = applyVideoTypeStyle(s.imagePrompt
    || `3D Pixar animation still, ${look}, all locked characters together fully in frame, medium shot waist up facing camera, ${s.aspect === '9:16' ? 'vertical' : 'landscape'} composition, cinematic light, identical face hairstyle and outfit in every scene, no text, no watermark`, s.videoType)
  return qcImagePrompt(raw, s.character, s.aspect).prompt
}

/** Animation prompt bhi QC se guzarta hai — harkat mein chehra/sar
 *  na badle, naya character na ghuse. Sab provider yahi use karte hain. */
export function buildAnimationPrompt(s: AnimatedSceneInput): string {
  const raw = `Animate this exact frame with natural full-body motion, ${videoTypeById(s.videoType).motionPrompt}. ${s.character.name}: ${s.character.lookEn || s.character.look}. Same face, hairstyle and outfit throughout, slow cinematic push-in, background moves gently, no text, no watermark, no new characters. Scene: ${s.visual || s.title}`
  return qcAnimationPrompt(raw, s.character).prompt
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

// Storyboard image bytes — route chain, ek down ho to doosra route:
//   1. STORYBOARD_IMAGE_API_URL bridge (env ho to)
//   2. Gemini Nano Banana — sirf GEMINI_IMAGE_ENABLED=1 ho to pehle
//      (paid-tier par per-image paisa, isliye explicit flag chahiye)
//   3. Pollinations flux free (referrer ke saath, 402/429 retry)
//   4. HuggingFace Inference FLUX.1-schnell (HF_TOKEN env ho to, free quota)
//   5. HF Space FLUX, phir Pollinations dobara chhota prompt
//   6. Gemini Nano Banana fallback — free route sab fail hon tab,
//      taaki video ruke nahi aur paisa bina wajah na lage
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
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.slice(0, 760))}?width=${w}&height=${h}&seed=${seed}&model=flux&referrer=mugtee.in`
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

async function hfInference(prompt: string, aspect: '9:16' | '16:9', seed: number, quality?: number): Promise<Buffer | null> {
  const token = process.env.HF_TOKEN?.trim()
  if (!token) return null
  // 1080 chuna ho to badi tasveer maango (864x1536) taki upscale kam pade.
  const [w, h] = quality === 1080
    ? (aspect === '9:16' ? [864, 1536] : [1536, 864])
    : (aspect === '9:16' ? [576, 1024] : [1024, 576])
  const r = await fetchT('https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ inputs: prompt.slice(0, 760), parameters: { width: w, height: h, seed } }),
  }, 120000).catch(() => null)
  if (!r || !r.ok) return null
  const buf = Buffer.from(await r.arrayBuffer())
  return validImage(buf) ? buf : null
}

// HuggingFace Space (Gradio) text-to-image — Pollinations down ho to
// ye free route. HF_TOKEN ho to ZeroGPU quota zyada milta hai.
async function hfSpaceImage(prompt: string, aspect: '9:16' | '16:9', seed: number, quality?: number): Promise<Buffer | null> {
  const hosts = (process.env.IMAGE_HF_SPACES || 'https://black-forest-labs-flux-1-schnell.hf.space')
    .split(',').map(x => x.trim().replace(/\/$/, '')).filter(Boolean)
  const token = process.env.HF_TOKEN?.trim()
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {}
  const [w, h] = quality === 1080
    ? (aspect === '9:16' ? [864, 1536] : [1536, 864])
    : (aspect === '9:16' ? [576, 1024] : [1024, 576])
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
        if (/prompt/i.test(x.label)) return prompt.slice(0, 760)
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

export async function storyboardImage(promptIn: string, aspect: '9:16' | '16:9', seedIn?: number, quality?: number, character?: { name: string; lookEn?: string }, referenceImage?: Buffer | null): Promise<StoryboardResult | null> {
  // 420 seema pehchan bachakar (28 Dec QC): seedha slice aakhir ke
  // niyam kaat deta tha — kaale modern armor wale ajnabi isiliye aaye.
  const prompt = character ? fitPrompt420(promptIn, character, aspect) : promptIn.slice(0, 760)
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
    // OpenAI pehla route (Vaibhav, 2 Jan 2027): FLUX character lock
    // nahi rakh pa raha tha. Reference image ho to wahi character
    // har scene mein. Key na ho/fail ho to neeche free route chalega.
    if (hasOpenAiImageKey()) {
      const oa = await generateOpenAiStoryboardImage(promptIn.slice(0, 4000), aspect, referenceImage)
      if (oa && validImage(oa)) return { buffer: oa, route: referenceImage ? 'openai-reference-lock' : 'openai' }
      console.log('[IMAGE_FALLBACK] free routes after openai')
    }
    if (geminiImageFirst()) {
      const gem = await geminiImage(prompt, aspect)
      if (gem) return { buffer: gem, route: 'gemini-nano-banana' }
    }
    if (quality === 1080) {
      // 1080 par badi tasveer pehle — Pollinations 432 par atka hai.
      const hfBig = await hfInference(prompt, aspect, seed, quality)
      if (hfBig) return { buffer: hfBig, route: 'hf-flux-864' }
      const spaceBig = await hfSpaceImage(prompt, aspect, seed, quality)
      if (spaceBig) return { buffer: spaceBig, route: 'hf-space-flux-864' }
    }
    const pol = await pollinations(prompt, aspect, seed, 1)
    if (pol) return { buffer: pol, route: 'pollinations' }
    const hf = await hfInference(prompt, aspect, seed, quality)
    if (hf) return { buffer: hf, route: 'hf-flux' }
    const space = await hfSpaceImage(prompt, aspect, seed, quality)
    if (space) return { buffer: space, route: 'hf-space-flux' }
    const pol2 = await pollinations(prompt.slice(0, 220), aspect, seed + 7, 1)
    if (pol2) return { buffer: pol2, route: 'pollinations-retry' }
    const gemFallback = await geminiImage(prompt, aspect)
    if (gemFallback) return { buffer: gemFallback, route: 'gemini-nano-banana-fallback' }
    return null
  } catch {
    return null
  }
}

export interface AnimatedResult {
  buffer: Buffer | null; reason: string; storyboard: Buffer | null; imageRoute: string
  provider: 'storyboard-motion' | 'paid-animation-api' | 'free-wan' | 'none'
  paidApiUsed: boolean
  /** Prompt QC report — score + kya sudhara, generation se pehle. */
  promptQc: string
}

// Ek scene ka MP4 bytes + sachchai wala reason.
// mode storyboard-motion: animation API/Wan chalega hi nahi, caller
// storyboard tasveer se Ken Burns motion clip banayega (free route).
// mode animation: paid API sirf enable+secure key ho tab; warna free
// Wan quota try hoga. Dono fail = storyboard-motion fallback, aur
// caller credit ka farak (270-35) wapas karega — jhootha animated nahi.
export async function renderAnimatedSceneDetailed(s: AnimatedSceneInput): Promise<AnimatedResult> {
  const timeoutMs = Math.max(30000, Number(process.env.ANIMATED_RENDER_TIMEOUT_MS) || 240000)
  const prompt = buildScenePrompt(s)
  const qc = qcImagePrompt(s.imagePrompt || prompt, s.character, s.aspect)
  const promptQc = `score-${qc.score}${qc.fixes.length ? ' fixes-' + qc.fixes.length : ''}`
  // Fresh image bane to character lock QC pakka (28 Dec raat):
  // galat character reject + dobara, max 3 try. User ki OK ki hui
  // storyboard / upload image par QC nahi — woh user ki pasand hai.
  let img: { buffer: Buffer; route: string } | null
  let freshQcUnverified = false
  if (s.storyboardImage) img = { buffer: s.storyboardImage, route: 'user-approved-storyboard' }
  else if (s.characterImage) img = { buffer: s.characterImage, route: 'user-character-upload' }
  else {
    const locked = await generateWithCharacterLock(s.character, s.voiceLine,
      (attempt, extraLock) => storyboardImage(extraLock ? `${extraLock}, ${prompt}` : prompt, s.aspect,
        characterSeed(s.character.name) + (attempt - 1) * 104729, s.quality, s.character))
    img = locked.image
    freshQcUnverified = locked.qc === 'unverified'
    if (!img && locked.qcReason !== 'image route down') {
      return { buffer: null, reason: 'character lock pass nahi hua — galat character wali image reject ki gayi, dobara try karo', storyboard: null, imageRoute: 'character-lock-fail', provider: 'none', paidApiUsed: false, promptQc }
    }
  }
  if (!img) return { buffer: null, reason: 'storyboard image nahi bani (sab free image route down)', storyboard: null, imageRoute: 'none', provider: 'none', paidApiUsed: false, promptQc }
  const image = img.buffer
  const mode: RenderMode = s.mode === 'animation' ? 'animation' : 'storyboard-motion'
  // Credit waste band (Vaibhav QC 28 Dec raat): fresh image ka
  // character QC na chala ho (Gemini down) to us par animation
  // credit bilkul nahi lagega — galat Krishna-Arjun morph hokar
  // video ban gaya tha. Storyboard pehle user ko dikhega, OK ke
  // baad wahi image animation mein jayegi. Tab tak storyboard-
  // motion fallback, credit farak wapas.
  if (mode === 'animation' && freshQcUnverified) {
    return {
      buffer: null,
      reason: 'character QC nahi chala — bina jaanchi image par animation credit nahi lagaya, storyboard pehle OK karo; storyboard-motion fallback, credit farak wapas',
      storyboard: image, imageRoute: img.route,
      provider: 'storyboard-motion', paidApiUsed: false, promptQc,
    }
  }
  if (mode === 'storyboard-motion') {
    return {
      buffer: null,
      reason: 'storyboard-motion plan — animation API nahi chala, koi paisa nahi laga',
      storyboard: image, imageRoute: img.route,
      provider: 'storyboard-motion', paidApiUsed: false, promptQc,
    }
  }

  // Paid animation API adapter (MITO jaisa pay-per-use). Key sirf
  // server env se aati hai (Vercel Sensitive), chat/code/frontend
  // mein kabhi nahi. Enable flag band ho to ye call hoga hi nahi.
  const paidStatus = s.allowPaidApi === false ? 'band' as const : paidAnimationApiStatus()
  // MITO-class model chuna gaya ho (ya default env set ho) to wahi
  // model chalega — Wan/HappyWan ke native raaste neeche hain, baaki
  // sab (Kling/Veo/Seedance/Runway/Luma/Pika/Hailuo/Higgsfield)
  // registry adapter se. Key/flag na ho to paisa zero, saaf reason,
  // storyboard-motion fallback — chupke se doosra paid model nahi.
  const chosenModel = (s.modelId || process.env.MUGTEE_DEFAULT_VIDEO_MODEL || '').trim().toLowerCase()
  if (s.allowPaidApi !== false && chosenModel && chosenModel !== 'wan' && chosenModel !== 'happywan') {
    const res = await animateWithModel(chosenModel, {
      prompt: buildAnimationPrompt(s),
      image,
      durationSec: s.durationSec,
      aspect: s.aspect,
      characterLock: `${s.character.name}: ${s.character.look}`,
    }, timeoutMs)
    if (res.buffer) {
      return { buffer: res.buffer, reason: res.reason, storyboard: image, imageRoute: img.route, provider: 'paid-animation-api', paidApiUsed: true, promptQc }
    }
    return { buffer: null, reason: res.reason, storyboard: image, imageRoute: img.route, provider: 'storyboard-motion', paidApiUsed: false, promptQc }
  }
  if (paidStatus === 'configured' && happyWanSelected()) {
    // HappyWan — Vaibhav ne 28 Dec 2026 link karne ko kaha. Key aur
    // official API URL env se aate hain, enable flag ke bina ye
    // call hoga hi nahi, paisa bina exact OK nahi lagega. Fail ho
    // to storyboard-motion fallback aur credit farak wapas.
    const hw = await generateHappyWanSceneVideo({
      prompt: buildAnimationPrompt(s),
      image,
      durationSec: s.durationSec,
      aspect: s.aspect,
      characterLock: `${s.character.name}: ${s.character.look}`,
      timeoutMs,
    })
    if (hw.ok) {
      return { buffer: hw.buffer, reason: hw.reason, storyboard: image, imageRoute: img.route, provider: 'paid-animation-api', paidApiUsed: true, promptQc }
    }
    return { buffer: null, reason: `${hw.reason} — storyboard-motion fallback, credit farak wapas`, storyboard: image, imageRoute: img.route, provider: 'storyboard-motion', paidApiUsed: false, promptQc }
  }
  if (paidStatus === 'configured' && hasWanVideoApiKey()) {
    // Wan API (Alibaba DashScope) native image-to-video — Vaibhav ka
    // chuna provider, 28 Dec 2026. Storyboard tasveer first frame,
    // base64 data URI (DashScope img_url dono leta hai). Key sirf
    // server env se; fail ho to storyboard-motion fallback aur
    // credit farak wapas, jhootha animated nahi.
    try {
      const mime = image[0] === 0x89 ? 'image/png' : 'image/jpeg'
      // Paid Wan native: 1080 chuna to asal 1080 maango.
      const [width, height] = s.quality === 1080
        ? (s.aspect === '9:16' ? [1080, 1920] : [1920, 1080])
        : (s.aspect === '9:16' ? [720, 1280] : [1280, 720])
      const result = await generateWanSceneVideo({
        prompt: buildAnimationPrompt(s),
        negativePrompt: QC_NEGATIVE_PROMPT,
        imageUrl: `data:${mime};base64,${image.toString('base64')}`,
        durationSec: s.durationSec,
        width, height,
        productionId: 'mugtee-director',
        sceneNumber: 1,
      })
      const dl = await fetchT(result.videoUrl, {}, 120000)
      if (dl.ok) {
        const buf = Buffer.from(await dl.arrayBuffer())
        if (buf.length > 10000) return { buffer: buf, reason: `animated: Wan API (${result.model})`, storyboard: image, imageRoute: img.route, provider: 'paid-animation-api', paidApiUsed: true, promptQc }
      }
      return { buffer: null, reason: 'Wan API video download nahi hua — storyboard-motion fallback, credit farak wapas', storyboard: image, imageRoute: img.route, provider: 'storyboard-motion', paidApiUsed: false, promptQc }
    } catch (e: any) {
      const code = e?.code ? String(e.code) : 'WAN_FAIL'
      return { buffer: null, reason: `Wan API fail (${code}) — storyboard-motion fallback, credit farak wapas`, storyboard: image, imageRoute: img.route, provider: 'storyboard-motion', paidApiUsed: false, promptQc }
    }
  }
  if (paidStatus === 'configured') {
    const url = (process.env.ANIMATION_API_URL?.trim() || process.env.WAN_API_URL?.trim()) as string
    const key = (process.env.ANIMATION_API_KEY?.trim() || process.env.WAN_API_TOKEN?.trim()) as string
    try {
      const r = await fetchT(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          prompt, imageBase64: image.toString('base64'),
          durationSec: s.durationSec, aspect: s.aspect,
          characterLock: `${s.character.name}: ${s.character.look}`,
        }),
      }, timeoutMs)
      if (r.ok) {
        const out = await r.json().catch(() => null) as any
        if (out?.videoBase64) return { buffer: Buffer.from(String(out.videoBase64), 'base64'), reason: 'animated: paid animation API', storyboard: image, imageRoute: img.route, provider: 'paid-animation-api', paidApiUsed: true, promptQc }
        const videoUrl = out?.videoUrl || out?.url
        if (videoUrl) {
          const dl = await fetchT(String(videoUrl), {}, 120000)
          if (dl.ok) return { buffer: Buffer.from(await dl.arrayBuffer()), reason: 'animated: paid animation API', storyboard: image, imageRoute: img.route, provider: 'paid-animation-api', paidApiUsed: true, promptQc }
        }
      }
      return { buffer: null, reason: `paid animation API se video nahi mila (${r.status}) — storyboard-motion fallback, credit farak wapas`, storyboard: image, imageRoute: img.route, provider: 'storyboard-motion', paidApiUsed: false, promptQc }
    } catch (e: any) {
      return { buffer: null, reason: 'paid animation API fail: ' + String(e?.message || e).slice(0, 120) + ' — storyboard-motion fallback', storyboard: image, imageRoute: img.route, provider: 'storyboard-motion', paidApiUsed: false, promptQc }
    }
  }

  // Paid API band/key nahi: free Wan quota se animation try karo.
  // Hamesha animation prompt (28 Dec QC): pehle free Wan ko static
  // image prompt jaata tha — morphing, rang badalna, cheez gayab
  // hona isiliye hua. Ab harkat + identity lock wala prompt hi jayega.
  const wanPrompt = buildAnimationPrompt(s) + (s.characterImage
    ? ' The uploaded image is the exact locked character: keep the same face, one head, one face, same outfit and colours in every frame. Do not replace the character, do not add new characters.'
    : ' The storyboard image is the exact locked frame: keep every face, outfit, colour and prop identical in every frame.') + ` Negative: ${QC_NEGATIVE_PROMPT}`
  const wan = await animateWithWan(image, wanPrompt, s.durationSec, timeoutMs)
  return {
    ...wan,
    reason: wan.buffer
      ? `${wan.reason} (paid API ${paidStatus}, paisa zero)`
      : `${wan.reason} (paid API ${paidStatus}) — storyboard-motion fallback, credit farak wapas`,
    storyboard: image, imageRoute: img.route,
    provider: wan.buffer ? 'free-wan' : 'storyboard-motion', paidApiUsed: false, promptQc,
  }
}

export async function renderAnimatedScene(s: AnimatedSceneInput): Promise<Buffer | null> {
  return (await renderAnimatedSceneDetailed(s)).buffer
}

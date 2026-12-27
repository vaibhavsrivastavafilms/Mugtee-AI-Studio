import 'server-only'

// HappyWan link — Vaibhav 28 Dec 2026: "Kar do link".
// Paisa bina Vaibhav ke exact OK nahi lagega, isliye ye adapter
// default band hai. Teen cheezein ek saath ho tabhi call hoga:
//   1. PAID_ANIMATION_API_ENABLED=1
//   2. ANIMATION_PROVIDER=happywan
//   3. HAPPYWAN_API_KEY + HAPPYWAN_API_URL server env mein (Vercel
//      Sensitive, Production+Preview) — chat/code/frontend mein kabhi nahi.
//
// HAPPYWAN_API_URL jaan-boojh kar code mein hardcode nahi hai: official
// HappyWan dashboard/docs se verified endpoint hi env mein lagega,
// taaki kisi lookalike site par key ya paisa na jaye. Endpoint ka
// contract wahi hai jo Mugtee ke generic paid adapter ka hai:
//   POST {prompt, imageBase64, durationSec, aspect, characterLock, model}
//   -> {videoBase64} ya {videoUrl|url}, Authorization: Bearer <key>
// Agar official API task/poll wala nikla, to sirf ye file badlegi,
// Director/credit wala hissa waisa hi rahega.
//
// Kharcha (27 Dec 2026 official site check): Standard $12/mahina,
// 880 credit, ek 5-sec 720p video ~30 credit (~₹38). 35-sec video
// (7 scene) ~210 credit. Paid membership bina API nahi chalega —
// membership khareedna Vaibhav ke exact OK ke baad hi hoga.

export function hasHappyWanApiKey(): boolean {
  return Boolean(process.env.HAPPYWAN_API_KEY?.trim())
}

export function happyWanApiUrl(): string | undefined {
  const url = process.env.HAPPYWAN_API_URL?.trim()
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    // Key sirf HTTPS par jayegi — http endpoint par kabhi nahi.
    return parsed.protocol === 'https:' ? url : undefined
  } catch {
    return undefined
  }
}

/** HappyWan chuna gaya hai kya (provider selection env se). */
export function happyWanSelected(): boolean {
  return process.env.ANIMATION_PROVIDER?.trim().toLowerCase() === 'happywan'
}

/** Call karne layak hai kya — enable flag caller check karta hai. */
export function happyWanConfigured(): boolean {
  return hasHappyWanApiKey() && Boolean(happyWanApiUrl())
}

export interface HappyWanSceneInput {
  prompt: string
  image: Buffer
  durationSec: number
  aspect: '9:16' | '16:9'
  characterLock: string
  timeoutMs: number
}

export type HappyWanSceneResult =
  | { ok: true; buffer: Buffer; reason: string }
  | { ok: false; reason: string }

async function fetchT(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: ctrl.signal })
  } finally {
    clearTimeout(t)
  }
}

// Ek scene ka animated MP4 HappyWan se. Fail ho to ok:false aur
// caller storyboard-motion fallback + credit farak wapas karega —
// jhootha animated kabhi nahi bolenge.
export async function generateHappyWanSceneVideo(
  s: HappyWanSceneInput,
): Promise<HappyWanSceneResult> {
  const url = happyWanApiUrl()
  const key = process.env.HAPPYWAN_API_KEY?.trim()
  if (!url || !key) {
    return { ok: false, reason: 'HappyWan key/API URL env mein nahi hai — paisa zero laga' }
  }
  const model = process.env.HAPPYWAN_MODEL?.trim() || undefined
  try {
    const r = await fetchT(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        prompt: s.prompt.slice(0, 800),
        imageBase64: s.image.toString('base64'),
        durationSec: s.durationSec,
        aspect: s.aspect,
        characterLock: s.characterLock,
        ...(model ? { model } : {}),
      }),
    }, s.timeoutMs)
    if (!r.ok) {
      return { ok: false, reason: `HappyWan API se video nahi mila (${r.status})` }
    }
    const out = await r.json().catch(() => null) as
      | { videoBase64?: string; videoUrl?: string; video_url?: string; url?: string }
      | null
    if (out?.videoBase64) {
      const buf = Buffer.from(String(out.videoBase64), 'base64')
      if (buf.length > 10000) return { ok: true, buffer: buf, reason: 'animated: HappyWan API' }
      return { ok: false, reason: 'HappyWan API ne khaali video diya' }
    }
    const videoUrl = out?.videoUrl || out?.video_url || out?.url
    if (videoUrl) {
      const dl = await fetchT(String(videoUrl), {}, 120000)
      if (dl.ok) {
        const buf = Buffer.from(await dl.arrayBuffer())
        if (buf.length > 10000) return { ok: true, buffer: buf, reason: 'animated: HappyWan API' }
      }
      return { ok: false, reason: 'HappyWan video download nahi hua' }
    }
    return { ok: false, reason: 'HappyWan API jawab mein video nahi tha' }
  } catch (e: any) {
    return {
      ok: false,
      reason: 'HappyWan API fail: ' + String(e?.message || e).slice(0, 120),
    }
  }
}

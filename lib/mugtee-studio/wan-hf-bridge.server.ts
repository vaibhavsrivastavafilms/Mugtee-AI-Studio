import 'server-only'

// Free Wan image-to-video bridge — Hugging Face Spaces (Gradio queue API).
// Server (Vercel) se seedha chalta hai, koi alag bridge server nahi chahiye.
//
// Kaise: Space ka /gradio_api/info padho, Image->Video endpoint dhoondho,
// defaults lo, storyboard image upload karo, prompt+duration override karo,
// /gradio_api/call/<fn> se job lagao, SSE se result ka intezaar karo,
// video file download karo. Ek Space quota/down ho to agla Space try karo.
//
// Env:
//   WAN_HF_SPACES   comma-separated Space hosts (default neeche wale free Wan Spaces)
//   HF_TOKEN        optional — ZeroGPU quota ke liye. Bina token anonymous
//                   quota jaldi khatm hota hai; free HF account ka token bhi
//                   chalega, PRO account par zyada quota milta hai.
//   WAN_DISABLED=1  animated band karo (caption fallback)

export const DEFAULT_WAN_SPACES = [
  'https://ridinthatjawn-wan-2-2-i2v-14b-custom-lora.hf.space',
  'https://saravutw-wan2-2-i2v-lightning-4-8step-custom.hf.space',
  'https://amisima-wan-2-2-i2v-studio.hf.space',
]

export function wanSpaces(): string[] {
  const raw = process.env.WAN_HF_SPACES?.trim()
  const list = raw ? raw.split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean) : DEFAULT_WAN_SPACES
  return list
}

export function wanBridgeEnabled(): boolean {
  return process.env.WAN_DISABLED !== '1' && wanSpaces().length > 0
}

function authHeaders(): Record<string, string> {
  const token = process.env.HF_TOKEN?.trim() || process.env.WAN_API_TOKEN?.trim()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Cookie jar — HF Spaces ke kai replicas hote hain; sticky session cookie
// bina upload/call/result alag replica par jaakar 404 deta hai.
class SpaceClient {
  private cookie = ''
  async fetch(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), timeoutMs)
    try {
      const r = await fetch(url, {
        ...init, signal: ctrl.signal,
        headers: { ...authHeaders(), ...(this.cookie ? { Cookie: this.cookie } : {}), ...(init.headers || {}) },
      })
      const setCookies = (r.headers as any).getSetCookie?.() as string[] | undefined
      if (setCookies?.length) this.cookie = setCookies.map(c => c.split(';')[0]).join('; ')
      return r
    } finally {
      clearTimeout(t)
    }
  }
}

interface GradioParam { label: string; component: string; parameter_default?: unknown }
interface GradioEndpoint { parameters: GradioParam[]; returns: { component: string }[] }

async function animateOnSpace(
  host: string, image: Buffer, prompt: string, durationSec: number, timeoutMs: number,
): Promise<Buffer> {
  const client = new SpaceClient()
  await client.fetch(`${host}/`, {}, 30000).catch(() => null) // sticky session cookie
  const infoRes = await client.fetch(`${host}/gradio_api/info`, {}, 30000)
  if (!infoRes.ok) throw new Error(`space info ${infoRes.status}`)
  const info = await infoRes.json() as { named_endpoints?: Record<string, GradioEndpoint> }
  let fn = ''
  let ep: GradioEndpoint | null = null
  for (const [name, e] of Object.entries(info.named_endpoints || {})) {
    if (e.parameters.some(p => p.component === 'Image') && e.returns.some(r => r.component === 'Video')) {
      fn = name.replace(/^\//, ''); ep = e; break
    }
  }
  if (!ep) throw new Error('space par image-to-video endpoint nahi')

  const fd = new FormData()
  fd.append('files', new Blob([new Uint8Array(image)], { type: 'image/jpeg' }), 'storyboard.jpg')
  const upRes = await client.fetch(`${host}/gradio_api/upload`, { method: 'POST', body: fd }, 60000)
  if (!upRes.ok) throw new Error(`upload ${upRes.status}`)
  const paths = await upRes.json() as string[]
  if (!paths?.[0]) throw new Error('upload path nahi mila')

  const data: unknown[] = ep.parameters.map(p => p.parameter_default ?? null)
  const firstImg = ep.parameters.findIndex(p => p.component === 'Image')
  ep.parameters.forEach((p, i) => {
    if (i === firstImg) data[i] = { path: paths[0], orig_name: 'storyboard.jpg', meta: { _type: 'gradio.FileData' } }
    else if (p.component === 'Image') data[i] = null
    if (/prompt/i.test(p.label) && !/negative/i.test(p.label)) data[i] = prompt
    if (/duration/i.test(p.label)) data[i] = Math.min(5, Math.max(2, durationSec))
  })

  const callRes = await client.fetch(`${host}/gradio_api/call/${fn}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data, session_hash: 'mugtee' + Math.random().toString(36).slice(2, 10) }),
  }, 60000)
  if (!callRes.ok) throw new Error(`call ${callRes.status}`)
  const { event_id } = await callRes.json() as { event_id?: string }
  if (!event_id) throw new Error('event_id nahi mila')

  const sse = await client.fetch(`${host}/gradio_api/call/${fn}/${event_id}`, {
    headers: { Accept: 'text/event-stream' },
  }, timeoutMs)
  if (!sse.ok || !sse.body) throw new Error(`sse ${sse.status}`)
  const reader = sse.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  let event = ''
  let result: unknown = null
  let errorMsg = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() || ''
    for (const line of lines) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) {
        const raw = line.slice(5).trim()
        if (event === 'complete') { try { result = JSON.parse(raw) } catch { /* ignore */ } }
        else if (event === 'error') {
          try {
            const parsed = JSON.parse(raw)
            errorMsg = typeof parsed === 'string' ? parsed : (parsed?.error || parsed?.message || raw)
          } catch { errorMsg = raw }
        }
      }
    }
    if (result || errorMsg) break
  }
  reader.cancel().catch(() => {})
  if (errorMsg) throw new Error(errorMsg.slice(0, 200))
  const out = Array.isArray(result) ? result : []
  const video = out.find((o: any) => o && typeof o === 'object' && (o.url || o.path)) as any
  if (!video) throw new Error('video result nahi mila')
  const videoUrl = video.url || `${host}/gradio_api/file=${video.path}`
  const dl = await client.fetch(String(videoUrl), {}, 120000)
  if (!dl.ok) throw new Error(`video download ${dl.status}`)
  return Buffer.from(await dl.arrayBuffer())
}

export interface WanResult { buffer: Buffer | null; reason: string }

// Saare Spaces ek-ek karke try karo; quota/down par agla.
export async function animateWithWan(
  image: Buffer, prompt: string, durationSec: number, timeoutMs: number,
): Promise<WanResult> {
  if (!wanBridgeEnabled()) return { buffer: null, reason: 'animated band hai (WAN_DISABLED)' }
  const reasons: string[] = []
  for (const host of wanSpaces()) {
    // 404 replica/session ki gadbad hoti hai — usi Space par dobara try karo.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const buffer = await animateOnSpace(host, image, prompt, durationSec, timeoutMs)
        if (buffer.length > 10000) return { buffer, reason: `animated: ${host}` }
        reasons.push(`${host}: khaali video`)
        break
      } catch (e: any) {
        const msg = String(e?.message || e).slice(0, 160)
        if (/404/.test(msg) && attempt < 2) continue
        reasons.push(`${host}: ${/quota|exceeded/i.test(msg) ? 'ZeroGPU quota khatm — HF_TOKEN env lagao' : msg}`)
        break
      }
    }
  }
  return { buffer: null, reason: reasons.join(' | ') }
}

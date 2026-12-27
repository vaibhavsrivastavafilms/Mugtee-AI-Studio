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
  // 27 Dec 2026 live-proven: isi Space se asal Wan clip bane the.
  'https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space',
  'https://ridinthatjawn-wan-2-2-i2v-14b-custom-lora.hf.space',
  'https://saravutw-wan2-2-i2v-lightning-4-8step-custom.hf.space',
]

export function wanSpaces(): string[] {
  const raw = process.env.WAN_HF_SPACES?.trim()
  const list = raw ? raw.split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean) : DEFAULT_WAN_SPACES
  return list
}

export function wanBridgeEnabled(): boolean {
  return process.env.WAN_DISABLED !== '1' && wanSpaces().length > 0
}

// HF_TOKENS: comma-separated free-account tokens, quota khatm ho to agla.
// HF_TOKEN / WAN_API_TOKEN purana single-token raasta bhi chalta hai.
export function hfTokens(): string[] {
  const list = (process.env.HF_TOKENS || '').split(',').map(t => t.trim()).filter(Boolean)
  const single = process.env.HF_TOKEN?.trim() || process.env.WAN_API_TOKEN?.trim()
  if (single && !list.includes(single)) list.push(single)
  return list
}

// Cookie jar — HF Spaces ke kai replicas hote hain; sticky session cookie
// bina upload/call/result alag replica par jaakar 404 deta hai.
class SpaceClient {
  private cookie = ''
  constructor(private token: string = '') {}
  async fetch(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), timeoutMs)
    try {
      const r = await fetch(url, {
        ...init, signal: ctrl.signal,
        headers: { ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}), ...(this.cookie ? { Cookie: this.cookie } : {}), ...(init.headers || {}) },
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
  host: string, image: Buffer, prompt: string, durationSec: number, timeoutMs: number, token: string = '',
): Promise<Buffer> {
  const client = new SpaceClient(token)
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

  // fn_index /config se lo, phir queue/join — /call wala raasta kai Spaces
  // par 404 deta tha, queue wala asal result/quota jawab deta hai.
  let fnIndex = 0
  try {
    const cfgRes = await client.fetch(`${host}/config`, {}, 30000)
    if (cfgRes.ok) {
      const cfg = await cfgRes.json() as any
      const idx = (cfg.dependencies || []).findIndex((d: any) => d.api_name === fn)
      if (idx >= 0) fnIndex = idx
    }
  } catch { /* fnIndex 0 */ }
  const sessionHash = 'mugtee' + Math.random().toString(36).slice(2, 12)
  const joinRes = await client.fetch(`${host}/gradio_api/queue/join`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data, fn_index: fnIndex, session_hash: sessionHash }),
  }, 60000)
  if (!joinRes.ok) throw new Error(`queue join ${joinRes.status}`)
  const sse = await client.fetch(`${host}/gradio_api/queue/data?session_hash=${sessionHash}`, {
    headers: { Accept: 'text/event-stream' },
  }, timeoutMs)
  if (!sse.ok || !sse.body) throw new Error(`sse ${sse.status}`)
  const reader = sse.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  let result: unknown = null
  let errorMsg = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() || ''
    for (const line of lines) {
      if (!line.startsWith('data:')) continue
      try {
        const msg = JSON.parse(line.slice(5).trim())
        if (msg.msg === 'process_completed') {
          if (msg.success && msg.output?.data) result = msg.output.data
          else errorMsg = String(msg.output?.error || msg.title || 'generation fail')
        }
      } catch { /* ignore */ }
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
  const tokens = hfTokens()
  const tokenRounds = tokens.length ? tokens : ['']
  for (const token of tokenRounds) {
   for (const host of wanSpaces()) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const buffer = await animateOnSpace(host, image, prompt, durationSec, timeoutMs, token)
        if (buffer.length > 10000) return { buffer, reason: `animated: ${host}` }
        reasons.push(`${host}: khaali video`)
        break
      } catch (e: any) {
        const msg = String(e?.message || e).slice(0, 160)
        if (/404/.test(msg) && attempt < 2) continue
        reasons.push(`${host}: ${/quota|exceeded/i.test(msg) ? 'ZeroGPU quota khatm' : msg}`)
        break
      }
    }
   }
   // Is token ka quota khatm — agla token try karo, warna ruk jao.
   if (!reasons.some(r => /quota/i.test(r))) break
  }
  return { buffer: null, reason: reasons.join(' | ') }
}

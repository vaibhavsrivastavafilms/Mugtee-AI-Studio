// Mugtee render plan (Vaibhav, 27 Dec 2026) — MITO jaisa API model:
//   Free plan        -> Wan HF animation (quota; paid API kabhi nahi)
//   Creator ₹499     -> credit se animation video
//   Studio ₹1,499    -> credit se animation video
// 1 video = lagbhag 35 second. Animation = 270 credit,
// storyboard-motion = 35 credit. Creator 400 credit = 1 animation
// + 3 storyboard-motion (kul 4), ya sirf storyboard-motion kul 11.

export type RenderMode = 'storyboard-motion' | 'animation'
export type PlanId = 'free' | 'creator' | 'studio'

export const VIDEO_CREDIT_COST = { animation: 270, storyboardMotion: 35 } as const

export function creditCostForMode(mode: RenderMode): number {
  return mode === 'animation' ? VIDEO_CREDIT_COST.animation : VIDEO_CREDIT_COST.storyboardMotion
}

/** Client jo bhi bheje, plan yahin pakka hota hai. Unknown = free. */
export function normalizePlanId(raw: unknown): PlanId {
  const p = String(raw || '').trim().toLowerCase()
  if (p === 'creator' || p === 'pro') return 'creator'
  if (p === 'studio' || p === 'agency') return 'studio'
  return 'free'
}

export function normalizeRenderMode(raw: unknown): RenderMode {
  return String(raw || '').trim().toLowerCase() === 'animation'
    ? 'animation'
    : 'storyboard-motion'
}

export interface ResolvedRenderPlan {
  planId: PlanId
  requestedMode: RenderMode
  /** Asal mein chalega ye mode — free par animation kabhi nahi. */
  mode: RenderMode
  creditCost: number
  animationAllowed: boolean
  downgraded: boolean
  reason: string
}

export function resolveRenderPlan(input: {
  planName?: unknown
  requestedMode?: unknown
}): ResolvedRenderPlan {
  const planId = normalizePlanId(input.planName)
  const requestedMode = normalizeRenderMode(input.requestedMode)
  const animationAllowed = true
  // Vaibhav 28 Dec 2026: animation chalu karo, HF se maro. Free par
  // sirf free Wan HF Spaces quota chalega; paid API free par kabhi
  // nahi (animated-render mein allowPaidApi se band). Quota khatm ho
  // to storyboard-motion fallback aur credit farak wapas.
  return {
    planId,
    requestedMode,
    mode: requestedMode,
    creditCost: creditCostForMode(requestedMode),
    animationAllowed,
    downgraded: false,
    reason: requestedMode === 'animation'
      ? (planId === 'free' ? 'Animation video — Wan HF quota, 270 credit' : 'Animation video — 270 credit')
      : 'Storyboard-motion video — 35 credit',
  }
}

// --- Credit preview (Vaibhav, 28 Dec 2026 19:47 IST) --------------
// Google Flow jaisa: generate dabane se PEHLE dikhe ki samay,
// Vertical/Landscape, model aur quality ke hisaab se kitna credit
// lagega, taki user credit bacha sake (360 chune to aadha credit).
// Hisaab (rectify 28 Dec 2026 21:43 IST): ek hi base har jagah —
// 35 second · 720 quality par animation 270, storyboard-motion 35.
// Plans, Director, documentary aur support agent sab yahi hisaab
// bolte hain. Pehle Director 35 second ke plan par 296/39 dikhata
// tha (32 par hisaab) jabki Plans 270/35 kehta tha — farak khatm.
// Samay ke hisaab se seedha hisaab —
// chhota video, kam credit. Vertical/Landscape dono mein pixel
// barabar, isliye credit barabar.
// Quality asal wahi jo banti hai (Vaibhav, 28 Dec 2026 19:52 IST:
// 1080 par bhi video bane). 360/720/1080 teeno asal file size mein
// render hote hain. Sachchai: storyboard tasveer ka source chhota
// aata hai (Pollinations 432, HF FLUX 576; 1080 par HF se 864 tak
// maanga jata hai) aur free Wan Space apne default size par deta
// hai, isliye 1080 file lanczos upscale + sharpen se banti hai —
// safaai 720 se zyada, par asal 1080 camera jaisi nahi. Paid Wan
// API chale to wahi 1080 native maanga jata hai. Ye baat UI par
// saaf likhi hai, jhootha 1080 kabhi nahi.
// Credit: 1080 = 720 ka dugna (pixel 2.25 guna, encode samay aur
// file size bhi badhta hai).

export type VideoQuality = 360 | 720 | 1080

export const QUALITY_OPTIONS: { quality: VideoQuality; available: boolean; factor: number; note: string }[] = [
  { quality: 360, available: true, factor: 0.5, note: 'Halki quality, aadha credit — credit bachane ke liye' },
  { quality: 720, available: true, factor: 1, note: 'Saaf quality — Shorts/Reel/YouTube ke liye sahi' },
  { quality: 1080, available: true, factor: 2, note: 'Sabse badi quality, 720 se dugna credit — file asal 1080 size ki, safaai source par nirbhar' },
]

export function normalizeQuality(raw: unknown): VideoQuality {
  const q = Number(raw)
  return q === 360 ? 360 : q === 1080 ? 1080 : 720
}

export function qualityDims(aspect: '9:16' | '16:9', quality: VideoQuality): { width: number; height: number } {
  const short = quality
  const long = Math.round(quality * 16 / 9)
  return aspect === '16:9' ? { width: long, height: short } : { width: short, height: long }
}

export interface CreditPreview {
  cost: number
  durationSec: number
  aspect: '9:16' | '16:9'
  mode: RenderMode
  quality: VideoQuality
  width: number
  height: number
}

/** Generate se pehle ka pakka hisaab — katauti bhi yahi hogi. */
export function creditPreview(input: {
  mode: RenderMode
  durationSec: number
  aspect: '9:16' | '16:9'
  quality: VideoQuality
}): CreditPreview {
  const base = creditCostForMode(input.mode)
  const factor = QUALITY_OPTIONS.find(q => q.quality === input.quality)?.factor ?? 1
  const sec = Math.max(1, input.durationSec || 35)
  const cost = Math.max(1, Math.ceil(base * (sec / 35) * factor))
  const { width, height } = qualityDims(input.aspect, input.quality)
  return { cost, durationSec: sec, aspect: input.aspect, mode: input.mode, quality: input.quality, width, height }
}

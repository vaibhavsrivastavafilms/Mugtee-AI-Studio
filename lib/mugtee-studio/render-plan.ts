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

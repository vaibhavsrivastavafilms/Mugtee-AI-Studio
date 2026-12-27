// Mugtee render plan (Vaibhav, 27 Dec 2026) — MITO jaisa API model:
//   Free plan        -> storyboard-motion video (koi paid API nahi)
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
  const animationAllowed = planId !== 'free'
  if (requestedMode === 'animation' && !animationAllowed) {
    return {
      planId,
      requestedMode,
      mode: 'storyboard-motion',
      creditCost: VIDEO_CREDIT_COST.storyboardMotion,
      animationAllowed,
      downgraded: true,
      reason: 'Free plan mein animation nahi milta — storyboard-motion video banega. Animation ke liye Creator ₹499 plan chahiye (270 credit/video).',
    }
  }
  return {
    planId,
    requestedMode,
    mode: requestedMode,
    creditCost: creditCostForMode(requestedMode),
    animationAllowed,
    downgraded: false,
    reason: requestedMode === 'animation'
      ? 'Animation video — 270 credit'
      : 'Storyboard-motion video — 35 credit',
  }
}

import 'server-only'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'
import { normalizePlanId, type PlanId } from './render-plan'

// Server-side entitlement — client ke bheje planName par bharosa nahi.
// Paid animation (API paisa) sirf tab jab login user ka asal profile
// plan Creator/Studio ho. Guest / free / trial = storyboard-motion.
// Kuch bhi fail ho to free — paisa galti se kabhi nahi lagega.

export interface RenderEntitlement {
  planId: PlanId
  signedIn: boolean
  userId: string | null
  credits: number | null
  source: 'profile' | 'guest' | 'unconfigured'
}

const PAID_PLAN_TYPES: Record<string, PlanId> = {
  CREATOR: 'creator',
  PRO: 'creator',
  STUDIO: 'studio',
  AGENCY: 'studio',
}

export async function getRenderEntitlement(): Promise<RenderEntitlement> {
  try {
    const supabase = await tryCreateSupabaseServerClient()
    if (!supabase) return { planId: 'free', signedIn: false, userId: null, credits: null, source: 'unconfigured' }
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { planId: 'free', signedIn: false, userId: null, credits: null, source: 'guest' }
    // credits column launch schema mein hai; purane schema par select
    // fail ho to sirf plan_type se kaam chalao.
    let row: any = null
    const withCredits = await supabase
      .from('profiles').select('plan_type, credits').eq('id', user.id).maybeSingle()
    if (!withCredits.error) row = withCredits.data
    else {
      const plain = await supabase
        .from('profiles').select('plan_type').eq('id', user.id).maybeSingle()
      row = plain.data
    }
    const planType = String(row?.plan_type || 'FREE').toUpperCase()
    const planId = PAID_PLAN_TYPES[planType] || normalizePlanId(planType)
    return {
      planId,
      signedIn: true,
      userId: user.id,
      credits: typeof row?.credits === 'number' ? row.credits : null,
      source: 'profile',
    }
  } catch {
    return { planId: 'free', signedIn: false, userId: null, credits: null, source: 'guest' }
  }
}

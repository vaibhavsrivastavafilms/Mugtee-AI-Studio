import 'server-only'
import { createSupabaseServiceClient } from '@/lib/supabase/service'
import { PLANS } from '@/lib/mugtee-studio/pipeline'
import { sendLifecycleMail } from '@/lib/mail/lifecycle-mail.server'

// One-time 30-din pack activation (auto-renew nahi).
// Duplicate protection: credit_ledger unique (user_id, idempotency_key),
// idempotency_key = razorpay_payment_<paymentId> — ek payment par credit ek baar.
// Profile/subscription set idempotent hai, isliye webhook + verify dono
// aayein to bhi credit dobara nahi milta, sirf period pakka hota hai.

export type OneTimePlanId = 'creator' | 'studio'

export function oneTimePlan(planId: string | null | undefined) {
  if (planId !== 'creator' && planId !== 'studio') return null
  return PLANS.find(p => p.id === planId) ?? null
}

const PROFILE_PLAN: Record<OneTimePlanId, string> = { creator: 'CREATOR', studio: 'STUDIO' }
// subscriptions.plan check constraint: free/creator/agency/pro — studio = agency.
const SUBSCRIPTION_PLAN: Record<OneTimePlanId, string> = { creator: 'creator', studio: 'agency' }

export async function activateOneTimePack(input: {
  userId: string
  planId: OneTimePlanId
  paymentId: string
  orderId: string
  amountPaise: number
  source: 'verify' | 'webhook'
}): Promise<{ ok: boolean; already?: boolean; credits?: number; periodEnd?: string; error?: string }> {
  const plan = oneTimePlan(input.planId)
  if (!plan) return { ok: false, error: 'Sahi plan nahi hai.' }
  if (input.amountPaise !== plan.price * 100) return { ok: false, error: 'Payment rakam plan se match nahi karti.' }

  const db = createSupabaseServiceClient()
  if (!db) return { ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY env mein nahi hai, plan chalu nahi ho paya.' }

  // 1) Credit ek baar — ledger unique key duplicate rokta hai.
  const { error: ledgerErr } = await db.from('credit_ledger').insert({
    user_id: input.userId,
    delta: plan.credits,
    reason: `razorpay_one_time_${input.planId}_30d`,
    idempotency_key: `razorpay_payment_${input.paymentId}`,
  })
  const already = Boolean(ledgerErr && /duplicate|unique/i.test(ledgerErr.message))
  if (ledgerErr && !already) return { ok: false, error: ledgerErr.message }

  // 2) Period: active pack bacha ho to uske aage 30 din, warna aaj se 30 din.
  //    Duplicate (webhook/verify doosri baar) par period dobara nahi badhta.
  const now = new Date()
  const { data: existing } = await db
    .from('subscriptions')
    .select('status, current_period_end, raw')
    .eq('user_id', input.userId)
    .maybeSingle()
  const existingRaw = (existing?.raw ?? {}) as { payment_id?: string }
  let periodEnd: Date
  if (already && existingRaw.payment_id === input.paymentId && existing?.current_period_end) {
    periodEnd = new Date(existing.current_period_end)
  } else {
    const base =
      existing?.status === 'active' && existing.current_period_end && new Date(existing.current_period_end) > now
        ? new Date(existing.current_period_end)
        : now
    periodEnd = new Date(base.getTime() + 30 * 24 * 60 * 60 * 1000)
  }

  const { error: subErr } = await db.from('subscriptions').upsert(
    {
      user_id: input.userId,
      plan: SUBSCRIPTION_PLAN[input.planId],
      status: 'active',
      amount: input.amountPaise,
      currency: 'INR',
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
      ends_at: periodEnd.toISOString(),
      raw: {
        provider: 'razorpay_one_time',
        auto_renew: false,
        plan_id: input.planId,
        payment_id: input.paymentId,
        order_id: input.orderId,
        source: input.source,
        activated_at: now.toISOString(),
      },
    },
    { onConflict: 'user_id' },
  )
  if (subErr) return { ok: false, error: subErr.message }

  const { error: profErr } = await db
    .from('profiles')
    .update({ plan_type: PROFILE_PLAN[input.planId] })
    .eq('id', input.userId)
  if (profErr) return { ok: false, error: profErr.message }

  // Audit log — fail ho to activation nahi rukta.
  await db.from('billing_events').insert({
    user_id: input.userId,
    provider: 'razorpay',
    event_type: already ? 'one_time_pack_duplicate_ignored' : 'one_time_pack_activated',
    plan: input.planId,
    amount: input.amountPaise,
    currency: 'INR',
    payload: { payment_id: input.paymentId, order_id: input.orderId, source: input.source, auto_renew: false },
  })

  // Pehla paid pack achievement mail (dedupe: sirf pehli baar, duplicate
  // webhook/verify par dobara nahi). Fail ho to activation nahi rukta.
  if (!already) {
    void sendLifecycleMail({
      userId: input.userId,
      event: 'first_paid_pack',
      meta: { plan: input.planId === 'studio' ? 'Studio' : 'Creator', credits: String(plan.credits) },
    })
  }
  return { ok: true, already, credits: plan.credits, periodEnd: periodEnd.toISOString() }
}

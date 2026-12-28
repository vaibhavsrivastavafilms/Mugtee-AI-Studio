import { NextResponse } from 'next/server'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'
import { createSupabaseServiceClient } from '@/lib/supabase/service'
import { claimWeeklyQuota, getWeeklyQuotaStatus } from '@/lib/billing/weekly-quota.server'
import { getReferralStats } from '@/lib/referral/referral-service'

// Code wala system (Vaibhav, 28 Dec 2026): hafte ka quota + referral code.
// GET: quota seema, is hafte mila ya nahi, reset din, apna referral
// code/link aur is hafte kitne dost se credit mila — sab saaf.
// POST: is hafte ka quota credit lo (ek account, ek hafte mein ek baar).

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function authedUser() {
  const supabase = await tryCreateSupabaseServerClient()
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } }
  return user
}

export async function GET() {
  const user = await authedUser()
  if (!user) return NextResponse.json({ error: 'Pehle login karo.', code: 'LOGIN_REQUIRED' }, { status: 401 })
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ error: 'Quota abhi chalu nahi ho paya.' }, { status: 501 })
  const [quota, referral] = await Promise.all([
    getWeeklyQuotaStatus(db, user.id),
    getReferralStats(db, user.id).catch(() => null),
  ])
  return NextResponse.json({ ok: true, ...quota, referral })
}

export async function POST() {
  const user = await authedUser()
  if (!user) return NextResponse.json({ error: 'Pehle login karo, phir quota lo.', code: 'LOGIN_REQUIRED' }, { status: 401 })
  const db = createSupabaseServiceClient()
  if (!db) return NextResponse.json({ error: 'Quota abhi chalu nahi ho paya, thodi der baad try karo.' }, { status: 501 })
  const result = await claimWeeklyQuota(db, user.id)
  if (!result.ok) {
    return NextResponse.json({ error: result.error, already: result.already ?? false }, { status: result.status ?? 400 })
  }
  return NextResponse.json({ ok: true, credits: result.credits })
}

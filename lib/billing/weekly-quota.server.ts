import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

// Code wala system (Vaibhav, 28 Dec 2026): Muse jaisa —
//   1. Hafte ka quota: har login user ko har hafte (Somvaar se Ravivaar,
//      IST) quota credit ek baar milega, seema aur reset din saaf dikhega.
//   2. Reference par extra token: dost referral code use kare to dono ko
//      extra credit milega.
// Galat use ki seema:
//   - Login zaroori, quota ek account ek hafte mein ek hi baar
//     (credit_ledger unique idempotency key).
//   - Referral credit ek invitee par ek hi baar, apna code khud par nahi
//     (referral-service mein pehle se band hai).
//   - Ek referrer ko ek hafte mein seema se zyada referral credit nahi —
//     code aage baant kar farm karna band.
// Rakam env se badli ja sakti hai, code mein pakki nahi:
//   MUGTEE_WEEKLY_QUOTA_CREDITS (default 35 = 1 storyboard-motion video)
//   MUGTEE_REFERRAL_CREDITS (default 70 dono ko = 2 storyboard-motion)
//   MUGTEE_REFERRAL_WEEKLY_CAP (default 5 dost/hafte)

function envInt(key: string, fallback: number, max: number): number {
  const n = Number(process.env[key])
  return Number.isFinite(n) && n > 0 ? Math.min(max, Math.floor(n)) : fallback
}

export function weeklyQuotaCredits(): number {
  return envInt('MUGTEE_WEEKLY_QUOTA_CREDITS', 35, 1200)
}
export function referralBonusCredits(): number {
  return envInt('MUGTEE_REFERRAL_CREDITS', 70, 1200)
}
export function referralWeeklyCap(): number {
  return envInt('MUGTEE_REFERRAL_WEEKLY_CAP', 5, 100)
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000

/** IST hafte ki jaankari: Somvaar 00:00 IST se agla Somvaar tak. */
export function istWeekInfo(now = new Date()): {
  weekKey: string
  weekStartUtc: Date
  resetAtUtc: Date
  resetLabel: string
} {
  const ist = new Date(now.getTime() + IST_OFFSET_MS)
  const day = ist.getUTCDay() // 0 Ravivaar … 6 Shanivaar (IST ghadi par)
  const sinceMonday = (day + 6) % 7
  const mondayIst = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() - sinceMonday)
  const weekStartUtc = new Date(mondayIst - IST_OFFSET_MS)
  const resetAtUtc = new Date(weekStartUtc.getTime() + 7 * 24 * 60 * 60 * 1000)
  const m = new Date(mondayIst)
  const weekKey = `${m.getUTCFullYear()}-${String(m.getUTCMonth() + 1).padStart(2, '0')}-${String(m.getUTCDate()).padStart(2, '0')}`
  const resetLabel = resetAtUtc.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long',
  })
  return { weekKey, weekStartUtc, resetAtUtc, resetLabel }
}

async function grantLedger(
  db: SupabaseClient,
  userId: string,
  delta: number,
  reason: string,
  idempotencyKey: string,
): Promise<'granted' | 'already' | 'failed'> {
  const { error } = await db.from('credit_ledger').insert({
    user_id: userId, delta, reason, idempotency_key: idempotencyKey,
  })
  if (!error) return 'granted'
  if (/duplicate|unique/i.test(error.message)) return 'already'
  return 'failed'
}

export interface WeeklyQuotaStatus {
  quota_credits: number
  claimed_this_week: boolean
  week_key: string
  reset_at: string
  reset_label: string
  referral_bonus_credits: number
  referral_weekly_cap: number
  referral_earned_this_week: number
}

export async function getWeeklyQuotaStatus(db: SupabaseClient, userId: string): Promise<WeeklyQuotaStatus> {
  const w = istWeekInfo()
  const { data: claim } = await db
    .from('credit_ledger').select('id')
    .eq('user_id', userId)
    .eq('idempotency_key', `weekly_quota_${w.weekKey}_${userId}`)
    .maybeSingle()
  const { count } = await db
    .from('credit_ledger').select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('reason', 'referral_bonus_referrer')
    .gte('created_at', w.weekStartUtc.toISOString())
  return {
    quota_credits: weeklyQuotaCredits(),
    claimed_this_week: !!claim,
    week_key: w.weekKey,
    reset_at: w.resetAtUtc.toISOString(),
    reset_label: w.resetLabel,
    referral_bonus_credits: referralBonusCredits(),
    referral_weekly_cap: referralWeeklyCap(),
    referral_earned_this_week: count ?? 0,
  }
}

export async function claimWeeklyQuota(
  db: SupabaseClient, userId: string,
): Promise<{ ok: boolean; credits?: number; already?: boolean; error?: string; status?: number }> {
  const w = istWeekInfo()
  const credits = weeklyQuotaCredits()
  const r = await grantLedger(db, userId, credits, 'weekly_quota', `weekly_quota_${w.weekKey}_${userId}`)
  if (r === 'already') {
    return { ok: false, already: true, status: 409, error: `Is hafte ka quota pehle mil chuka hai. Naya quota ${w.resetLabel} ko milega.` }
  }
  if (r === 'failed') return { ok: false, status: 502, error: 'Quota credit nahi jud paya, thodi der baad try karo.' }
  return { ok: true, credits }
}

/** Dost code use kare to dono ko extra credit. Referrer ki hafte ki seema hai. */
export async function grantReferralCredits(
  db: SupabaseClient, referrerId: string, inviteeId: string,
): Promise<{ invitee_credits: number; referrer_credits: number; referrer_capped: boolean }> {
  const bonus = referralBonusCredits()
  const w = istWeekInfo()
  const invitee = await grantLedger(db, inviteeId, bonus, 'referral_bonus_invitee', `referral_bonus_invitee_${inviteeId}`)

  const { count } = await db
    .from('credit_ledger').select('id', { count: 'exact', head: true })
    .eq('user_id', referrerId)
    .eq('reason', 'referral_bonus_referrer')
    .gte('created_at', w.weekStartUtc.toISOString())
  let referrerCredits = 0
  let capped = false
  if ((count ?? 0) >= referralWeeklyCap()) {
    capped = true
  } else {
    const r = await grantLedger(db, referrerId, bonus, 'referral_bonus_referrer', `referral_bonus_referrer_${inviteeId}`)
    if (r === 'granted') referrerCredits = bonus
  }
  return {
    invitee_credits: invitee === 'granted' ? bonus : 0,
    referrer_credits: referrerCredits,
    referrer_capped: capped,
  }
}

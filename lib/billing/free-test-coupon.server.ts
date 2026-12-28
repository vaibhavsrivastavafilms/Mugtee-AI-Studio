import 'server-only'
import { createHash, timingSafeEqual } from 'crypto'
import { createSupabaseServiceClient } from '@/lib/supabase/service'

// Free test coupon (Vaibhav, 28 Dec 2026): 5 user ko free test dena hai.
// Code sirf Vercel env FREE_TEST_COUPON_CODE mein rehta hai — code/chat/
// repo mein kabhi nahi. Vaibhav code khud banakar env mein daale aur
// sirf un 5 logon ko bheje jinhe test dena hai.
// Seema (galat use rokne ke liye):
//   - Login zaroori, ek account ek hi baar (credit_ledger unique key).
//   - Kul redemption seema FREE_TEST_COUPON_MAX (default 5) — uske baad
//     code apne aap band, aage share ho jaye to bhi credit nahi milega.
//   - Aakhri tareekh FREE_TEST_COUPON_EXPIRES (ISO date) ho to uske
//     baad band. Na ho to seema poori hone tak chalu.
//   - Credit FREE_TEST_COUPON_CREDITS (default 400 = Creator pack jitna:
//     1 animation 270 + 3 storyboard-motion 35).
// Plan type nahi badalta — paid API/watermark wala paid haq nahi milta,
// sirf credit milta hai. Animation free Wan quota se hi chalega,
// quota na ho to storyboard-motion fallback aur credit farak wapas.

export interface FreeTestCouponConfig {
  credits: number
  maxRedemptions: number
  expiresAt: string | null
}

function config(): (FreeTestCouponConfig & { code: string }) | null {
  const code = (process.env.FREE_TEST_COUPON_CODE || '').trim()
  if (!code) return null
  const credits = Math.min(1200, Math.max(1, Number(process.env.FREE_TEST_COUPON_CREDITS) || 400))
  const maxRedemptions = Math.min(100, Math.max(1, Number(process.env.FREE_TEST_COUPON_MAX) || 5))
  const expiresAt = (process.env.FREE_TEST_COUPON_EXPIRES || '').trim() || null
  return { code, credits, maxRedemptions, expiresAt }
}

export function freeTestCouponStatus(): { configured: boolean } & Partial<FreeTestCouponConfig> {
  const c = config()
  if (!c) return { configured: false }
  return { configured: true, credits: c.credits, maxRedemptions: c.maxRedemptions, expiresAt: c.expiresAt }
}

function codeMatches(given: string, expected: string): boolean {
  const a = createHash('sha256').update(given.trim().toUpperCase()).digest()
  const b = createHash('sha256').update(expected.trim().toUpperCase()).digest()
  return timingSafeEqual(a, b)
}

// Ledger reason mein code nahi, sirf uska chhota hash — code badlo to
// purani ginati naye code par nahi lagegi.
function couponKey(code: string): string {
  return createHash('sha256').update(code.trim().toUpperCase()).digest('hex').slice(0, 12)
}

export async function redeemFreeTestCoupon(input: {
  userId: string
  code: string
}): Promise<{ ok: boolean; credits?: number; already?: boolean; error?: string; status?: number }> {
  const c = config()
  if (!c) return { ok: false, status: 501, error: 'Free test coupon abhi chalu nahi hai.' }
  if (!input.code || !codeMatches(input.code, c.code)) {
    return { ok: false, status: 400, error: 'Coupon code sahi nahi hai. Code dobara jaanch kar daalo.' }
  }
  if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) {
    return { ok: false, status: 410, error: 'Ye free test coupon khatm ho gaya hai.' }
  }
  const db = createSupabaseServiceClient()
  if (!db) return { ok: false, status: 501, error: 'Coupon abhi chalu nahi ho paya, thodi der baad try karo.' }

  const reason = `free_test_coupon_${couponKey(c.code)}`
  // Kul seema: is coupon se kitne account credit le chuke.
  const { count, error: countErr } = await db
    .from('credit_ledger')
    .select('id', { count: 'exact', head: true })
    .eq('reason', reason)
  if (countErr) return { ok: false, status: 502, error: 'Coupon jaanch nahi ho payi, thodi der baad try karo.' }
  if ((count ?? 0) >= c.maxRedemptions) {
    return { ok: false, status: 410, error: 'Free test ki jagah poori ho gayi hai — ye coupon ab band hai.' }
  }

  const { error: ledgerErr } = await db.from('credit_ledger').insert({
    user_id: input.userId,
    delta: c.credits,
    reason,
    idempotency_key: `free_test_coupon_${couponKey(c.code)}_${input.userId}`,
  })
  if (ledgerErr) {
    if (/duplicate|unique/i.test(ledgerErr.message)) {
      return { ok: false, already: true, status: 409, error: 'Is account par free test credit pehle mil chuka hai — ek account ek hi baar.' }
    }
    return { ok: false, status: 502, error: 'Credit nahi jud paya, thodi der baad try karo.' }
  }
  return { ok: true, credits: c.credits }
}

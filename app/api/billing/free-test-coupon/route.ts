import { NextResponse } from 'next/server'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'
import { freeTestCouponStatus, redeemFreeTestCoupon } from '@/lib/billing/free-test-coupon.server'

// Free test coupon (Vaibhav, 28 Dec 2026): chune hue 5 user ko bina
// payment Creator jitna credit. Login zaroori taki credit sahi account
// mein jaye aur ek account dobara na le sake. Code env mein rehta hai.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(freeTestCouponStatus())
}

export async function POST(req: Request) {
  const { code } = await req.json().catch(() => ({}))
  const supabase = await tryCreateSupabaseServerClient()
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } }
  if (!user) {
    return NextResponse.json(
      { error: 'Pehle login karo, phir coupon lagao — credit sahi account mein milega.', code: 'LOGIN_REQUIRED' },
      { status: 401 },
    )
  }
  const result = await redeemFreeTestCoupon({ userId: user.id, code: String(code || '') })
  if (!result.ok) {
    return NextResponse.json({ error: result.error, already: result.already ?? false }, { status: result.status ?? 400 })
  }
  return NextResponse.json({ ok: true, credits: result.credits })
}

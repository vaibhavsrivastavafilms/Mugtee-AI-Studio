import { NextResponse } from 'next/server'
import { createHmac, timingSafeEqual } from 'crypto'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'
import { activateOneTimePack, oneTimePlan } from '@/lib/billing/one-time-pack.server'

// Razorpay one-time 30-din pack (auto-renew nahi).
// Keys env se aati hain, code mein kabhi nahi:
// RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (Vercel env).
// POST = server se order, PUT = signature verify + plan/credit activation.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function keys() {
  const keyId = process.env.RAZORPAY_KEY_ID
  const secret = process.env.RAZORPAY_KEY_SECRET
  return keyId && secret ? { keyId, secret } : null
}

async function signedInUser() {
  const supabase = await tryCreateSupabaseServerClient()
  if (!supabase) return null
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function POST(req: Request) {
  const { planId } = await req.json().catch(() => ({}))
  const plan = oneTimePlan(planId)
  if (!plan) return NextResponse.json({ error: 'Sahi plan chuno.' }, { status: 400 })

  const user = await signedInUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Pehle login karo, phir pack lo — taaki credit sahi account mein mile.', code: 'LOGIN_REQUIRED' },
      { status: 401 },
    )
  }

  const k = keys()
  if (!k) {
    return NextResponse.json(
      { error: 'Payment abhi chalu nahi hai. Razorpay keys lagte hi UPI / card se payment hoga.', code: 'RAZORPAY_NOT_CONFIGURED' },
      { status: 501 },
    )
  }

  const auth = Buffer.from(`${k.keyId}:${k.secret}`).toString('base64')
  const r = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount: plan.price * 100,
      currency: 'INR',
      receipt: `mugtee-${plan.id}-${Date.now()}`,
      notes: { plan: plan.id, app_plan: plan.id, app_user_id: user.id, kind: 'one_time_30d', auto_renew: 'false' },
    }),
  })
  const order = await r.json().catch(() => ({}))
  if (!r.ok || !order.id) {
    return NextResponse.json({ error: 'Order nahi bana, paisa kata nahi hai. Dobara try karo.' }, { status: 502 })
  }
  return NextResponse.json({
    orderId: order.id,
    amount: order.amount,
    currency: 'INR',
    keyId: k.keyId,
    plan: plan.id,
    planName: plan.name,
    credits: plan.credits,
    email: user.email ?? '',
  })
}

export async function PUT(req: Request) {
  // Payment verify: signature + Razorpay se payment/order ki asal jaanch,
  // uske baad hi plan/credit chalu. Fail/cancel par yaha kuch nahi hota.
  const { orderId, paymentId, signature } = await req.json().catch(() => ({}))
  if (!orderId || !paymentId || !signature) {
    return NextResponse.json({ verified: false, error: 'Payment ki jaankari adhoori hai.' }, { status: 400 })
  }
  const user = await signedInUser()
  if (!user) return NextResponse.json({ verified: false, error: 'Pehle login karo.' }, { status: 401 })

  const k = keys()
  if (!k) return NextResponse.json({ verified: false, error: 'Payment chalu nahi hai.' }, { status: 501 })

  const expected = createHmac('sha256', k.secret).update(`${orderId}|${paymentId}`).digest('hex')
  const sigOk =
    expected.length === String(signature).length &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)))
  if (!sigOk) return NextResponse.json({ verified: false, error: 'Signature match nahi hua, plan chalu nahi hua.' }, { status: 400 })

  const auth = Buffer.from(`${k.keyId}:${k.secret}`).toString('base64')
  const [payRes, ordRes] = await Promise.all([
    fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, { headers: { Authorization: `Basic ${auth}` } }),
    fetch(`https://api.razorpay.com/v1/orders/${orderId}`, { headers: { Authorization: `Basic ${auth}` } }),
  ])
  const payment = await payRes.json().catch(() => ({}))
  const order = await ordRes.json().catch(() => ({}))
  if (!payRes.ok || !ordRes.ok) {
    return NextResponse.json({ verified: false, error: 'Payment ki jaanch nahi ho payi, thodi der mein dobara try karo.' }, { status: 502 })
  }
  const plan = oneTimePlan(order?.notes?.plan)
  if (!plan || order?.notes?.app_user_id !== user.id || payment?.order_id !== orderId) {
    return NextResponse.json({ verified: false, error: 'Ye payment is account/plan ka nahi lagta, plan chalu nahi hua.' }, { status: 400 })
  }
  if (payment?.status !== 'captured' && payment?.status !== 'authorized') {
    return NextResponse.json({ verified: false, error: 'Payment poora nahi hua, plan chalu nahi hua. Paisa kata ho to bank se wapas aayega.' }, { status: 400 })
  }

  const result = await activateOneTimePack({
    userId: user.id,
    planId: plan.id as 'creator' | 'studio',
    paymentId,
    orderId,
    amountPaise: Number(payment.amount),
    source: 'verify',
  })
  if (!result.ok) {
    return NextResponse.json({ verified: true, activated: false, error: result.error }, { status: 500 })
  }
  return NextResponse.json({
    verified: true,
    activated: true,
    already: Boolean(result.already),
    plan: plan.id,
    credits: result.credits,
    periodEnd: result.periodEnd,
  })
}

import { NextResponse } from 'next/server'
import { createHmac } from 'crypto'
import { PLANS } from '@/lib/mugtee-studio/pipeline'
// Razorpay: keys env se aati hain, code mein kabhi nahi.
// RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET set hote hi order banna chalu.
export async function POST(req: Request) {
  const { planId } = await req.json().catch(() => ({}))
  const plan = PLANS.find(p => p.id === planId)
  if (!plan || plan.price === 0) return NextResponse.json({ error: 'Sahi plan chuno.' }, { status: 400 })
  const keyId = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !secret) return NextResponse.json({ error: 'Payment abhi chalu nahi hai. Razorpay keys lagte hi UPI se payment hoga.', code: 'RAZORPAY_NOT_CONFIGURED' }, { status: 501 })
  const auth = Buffer.from(`${keyId}:${secret}`).toString('base64')
  const r = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: plan.price * 100, currency: 'INR', receipt: `mugtee-${plan.id}-${Date.now()}`, notes: { plan: plan.id } }),
  })
  const order = await r.json()
  if (!r.ok) return NextResponse.json({ error: 'Order nahi bana, dobara try karo.' }, { status: 502 })
  return NextResponse.json({ orderId: order.id, amount: order.amount, currency: 'INR', keyId, plan: plan.id })
}
export async function PUT(req: Request) {
  // Payment verify: signature check
  const { orderId, paymentId, signature } = await req.json().catch(() => ({}))
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) return NextResponse.json({ error: 'Payment chalu nahi hai.' }, { status: 501 })
  const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex')
  return NextResponse.json({ verified: expected === signature })
}

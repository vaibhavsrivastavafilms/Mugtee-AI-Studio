import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Health check (Gate 2 B5): pehle ye route tha hi nahi, /api/health 500
// deta tha aur monitoring andha tha. Ab asal status: server, Supabase
// config, image route config, payment config — secret kabhi nahi.
export async function GET() {
  const checks: Record<string, string> = { server: 'ok' }
  const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (supaUrl) {
    try {
      const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      const r = await fetch(`${supaUrl}/auth/v1/health`, {
        headers: anon ? { apikey: anon } : {},
        signal: AbortSignal.timeout(5000),
      })
      checks.supabase = r.status < 500 ? 'ok' : `http-${r.status}` // 401 = server zinda, key check alag
    } catch { checks.supabase = 'unreachable' }
  } else checks.supabase = 'not-configured'
  checks.imageRoute = process.env.STORYBOARD_IMAGE_API_URL ? 'bridge'
    : process.env.HF_TOKEN ? 'pollinations+hf' : 'pollinations'
  checks.payment = process.env.RAZORPAY_KEY_ID ? 'configured' : 'not-configured'
  checks.chatbot = process.env.EMERGENT_LLM_KEY ? 'configured' : 'not-configured'
  const degraded = checks.supabase !== 'ok'
  return NextResponse.json(
    { status: degraded ? 'degraded' : 'ok', time: new Date().toISOString(), checks },
    { status: degraded ? 503 : 200 })
}

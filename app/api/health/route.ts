import { NextResponse } from 'next/server'
import { modelRegistrySummary } from '@/lib/mugtee-studio/model-adapters.server'
import { toolsSummary } from '@/lib/mugtee-studio/tools/registry'
import { voiceStatusSummary } from '@/lib/mugtee-studio/voice-providers.server'
import { geminiStatus, geminiProbe } from '@/lib/mugtee-studio/gemini.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Health check (Gate 2 B5): pehle ye route tha hi nahi, /api/health 500
// deta tha aur monitoring andha tha. Ab asal status: server, Supabase
// config, image route config, payment config — secret kabhi nahi.
export async function GET(req: Request) {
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
  const hfCount = (process.env.HF_TOKENS || '').split(',').filter(t => t.trim()).length
    + (process.env.HF_TOKEN || process.env.WAN_API_TOKEN ? 1 : 0)
  checks.animation = process.env.WAN_DISABLED === '1' ? 'band'
    : hfCount ? `wan-spaces+${hfCount}-token` : 'wan-spaces-anonymous-quota'
  // Render plan: free storyboard-motion, paid credit animation.
  // Paid API band ho to paisa zero — status mein secret kabhi nahi.
  const happyWanSelected =
    process.env.ANIMATION_PROVIDER?.trim().toLowerCase() === 'happywan'
  const paidConfigured = happyWanSelected
    ? Boolean(process.env.HAPPYWAN_API_KEY && process.env.HAPPYWAN_API_URL)
    : Boolean(
        process.env.WAN_API_KEY || process.env.WAN_VIDEO_API_KEY ||
        process.env.DASHSCOPE_API_KEY ||
        ((process.env.ANIMATION_API_URL || process.env.WAN_API_URL) &&
         (process.env.ANIMATION_API_KEY || process.env.WAN_API_TOKEN)))
  checks.renderPlan = process.env.PAID_ANIMATION_API_ENABLED === '1'
    ? (paidConfigured
        ? `free-wan-animation+paid-animation-api-configured${happyWanSelected ? '-happywan' : ''}`
        : `free-wan-animation+paid-animation-api-key-nahi${happyWanSelected ? '-happywan' : ''}`)
    : `free-wan-animation+paid-animation-api-band${happyWanSelected ? '-happywan-chuna' : ''}`
  // MITO-class model registry: kitne model key ke saath taiyaar —
  // naam aur ginti hi, secret kabhi nahi.
  checks.models = modelRegistrySummary()
  checks.tools = toolsSummary()
  // Awaaz: ElevenLabs server/BYOK, open-source raaste — secret kabhi nahi.
  checks.voice = voiceStatusSummary()
  // Gemini (28 Dec): script brain + awaaz + tasveer fallback —
  // kaun sa hissa chalu hai, secret kabhi nahi.
  checks.gemini = new URL(req.url).searchParams.get('gemini') === 'probe'
    ? await geminiProbe() : geminiStatus()
  if (checks.gemini !== 'key-nahi' && checks.gemini !== 'band') {
    checks.imageRoute = `${checks.imageRoute}+gemini`
  }
  checks.payment = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET ? 'configured-one-time-30d' : 'not-configured'
  checks.webhook = process.env.RAZORPAY_WEBHOOK_SECRET ? 'configured' : 'not-configured'
  checks.characterUpload = 'chalu-image-to-video'
  checks.chatbot = process.env.EMERGENT_LLM_KEY ? 'configured' : 'not-configured'
  const degraded = checks.supabase !== 'ok'
  return NextResponse.json(
    { status: degraded ? 'degraded' : 'ok', time: new Date().toISOString(), checks },
    { status: degraded ? 503 : 200 })
}

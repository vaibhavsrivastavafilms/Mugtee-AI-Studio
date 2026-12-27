import { NextRequest, NextResponse } from 'next/server'
import { buildSceneClip } from '@/lib/mugtee-studio/scene-clip.server'
import { parseVoiceConfig, parseVoiceProvider } from '@/lib/mugtee-studio/voice-providers.server'
import { resolveRenderPlan } from '@/lib/mugtee-studio/render-plan'
import { getRenderEntitlement } from '@/lib/mugtee-studio/entitlement.server'
import { checkFreeBetaLimit, clientIp } from '@/lib/mugtee-studio/beta-limit.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

// Ek scene ka clip — job queue ka ek kadam. Director page har scene ke liye
// alag call karta hai, isliye Vercel timeout poori film ko nahi maarta aur
// progress asli dikhta hai. Ant mein /assemble clips jodkar MP4 deta hai.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as any
  const s = body?.scene
  if (!s) return NextResponse.json({ error: 'Scene chahiye.' }, { status: 400 })
  try {
    // Render plan server par pakka: Free/guest = storyboard-motion,
    // animation sirf login Creator ₹499 / Studio profile par.
    // Client ka planName paid animation ke liye kaafi nahi hai.
    const entitlement = await getRenderEntitlement()
    if (entitlement.planId === 'free') {
      const lim = checkFreeBetaLimit(clientIp(req))
      if (!lim.ok) return NextResponse.json({ error: 'Aaj ki free seema poori ho gayi hai. Kal dobara try karo — is try ka koi credit nahi kata.', code: 'FREE_BETA_LIMIT', creditCharged: false, limit: lim.limit }, { status: 429 })
    }
    const renderPlan = resolveRenderPlan({
      planName: entitlement.planId,
      requestedMode: body?.renderMode,
    })
    const clip = await buildSceneClip({
      title: String(s.title || 'Scene'),
      voiceLine: String(s.voiceLine || ''),
      visual: s.visual, imagePrompt: s.imagePrompt,
      durationSec: Number(s.durationSec) || 5,
      totalSec: Number(body?.totalSec) || undefined,
      aspect: body?.aspect === '16:9' ? '16:9' : '9:16',
      planName: entitlement.planId,
      renderMode: renderPlan.mode,
      // MITO-class model chunav — server registry mein na ho/key na
      // ho to paid call hoga hi nahi, storyboard fallback milega.
      voiceProvider: parseVoiceProvider(body?.voiceProvider),
      // BYOK: user ki key/apna open-source server sirf is render ke
      // liye aata hai — server save/log nahi karta.
      voiceConfig: parseVoiceConfig(body?.voiceConfig),
      modelId: typeof body?.model === 'string' ? body.model.slice(0, 40) : undefined,
      character: {
        // Default Mugtee robot mat ghusao — character na aaye to scene
        // ka apna character bane, billi wala robot har video mein nahi.
        name: String(body?.character?.name || 'Main character').slice(0, 40),
        look: String(body?.character?.look || '').slice(0, 160),
        lookEn: body?.character?.lookEn ? String(body.character.lookEn).slice(0, 220) : undefined,
        voice: String(body?.character?.voice || '').slice(0, 80),
      },
    })
    return new NextResponse(clip.buffer as any, {
      headers: {
        'Content-Type': 'video/mp4',
        'X-Mugtee-Animated': clip.animated ? 'yes' : 'no',
        'X-Mugtee-Reason': encodeURIComponent(clip.reason.slice(0, 300)),
        'X-Mugtee-Voice-Route': clip.voiceRoute,
        'X-Mugtee-Music': clip.music ? 'yes' : 'no',
        'X-Mugtee-Caption': clip.caption ? `yes-${clip.captionPngBytes}` : 'no',
        'X-Mugtee-Image-Route': clip.imageRoute,
        'X-Mugtee-Render-Mode': clip.renderMode,
        'X-Mugtee-Requested-Mode': renderPlan.requestedMode,
        'X-Mugtee-Plan': entitlement.planId,
        'X-Mugtee-Credit-Cost': String(renderPlan.creditCost),
        'X-Mugtee-Provider': clip.provider,
        'X-Mugtee-Paid-Api-Used': clip.paidApiUsed ? 'yes' : 'no',
        'X-Mugtee-Prompt-QC': clip.promptQc,
        'X-Mugtee-Plan-Reason': encodeURIComponent(renderPlan.reason.slice(0, 300)),
      },
    })
  } catch (e: any) {
    const msg = String(e?.message || 'unknown')
    if (msg.startsWith('IMAGE_ROUTE_DOWN')) {
      return NextResponse.json(
        { error: msg.replace('IMAGE_ROUTE_DOWN: ', ''), code: 'IMAGE_ROUTE_DOWN', creditCharged: false },
        { status: 502 })
    }
    return NextResponse.json({ error: 'Scene render fail: ' + msg }, { status: 500 })
  }
}

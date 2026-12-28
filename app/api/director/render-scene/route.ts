import { NextRequest, NextResponse } from 'next/server'
import { buildSceneClip } from '@/lib/mugtee-studio/scene-clip.server'
import { parseVoiceConfig, parseVoiceProvider } from '@/lib/mugtee-studio/voice-providers.server'
import { resolveRenderPlan, normalizeQuality } from '@/lib/mugtee-studio/render-plan'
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
    // Character image upload (Vaibhav, 28 Dec 2026): data URL aata
    // hai, sirf image, 3MB tak, magic bytes jaanch. Sirf is render
    // ke liye memory mein — save/log/share kabhi nahi.
    let characterImage: Buffer | undefined
    if (typeof body?.characterImage === 'string' && body.characterImage) {
      const m = body.characterImage.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/)
      if (!m) return NextResponse.json({ error: 'Character image sahi nahi hai — PNG, JPG ya WebP image do.' }, { status: 400 })
      const buf = Buffer.from(m[2], 'base64')
      const magicOk = (buf[0] === 0xff && buf[1] === 0xd8) || (buf[0] === 0x89 && buf[1] === 0x50) ||
        (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')
      if (!magicOk || buf.length < 1000) return NextResponse.json({ error: 'Character image padhi nahi gayi — doosri image try karo.' }, { status: 400 })
      if (buf.length > 3_000_000) return NextResponse.json({ error: 'Character image 3MB se badi hai — chhoti image do.' }, { status: 400 })
      characterImage = buf
    }
    // OK ki hui storyboard image (Vaibhav niyam, 28 Dec 2026): jo
    // image user ne dekhi aur OK ki, video usi se banega.
    let approvedStoryboard: Buffer | undefined
    if (typeof body?.storyboardImage === 'string' && body.storyboardImage) {
      const m = body.storyboardImage.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/)
      if (!m) return NextResponse.json({ error: 'Storyboard image sahi nahi hai — storyboard dobara banao.' }, { status: 400 })
      const buf = Buffer.from(m[2], 'base64')
      const magicOk = (buf[0] === 0xff && buf[1] === 0xd8) || (buf[0] === 0x89 && buf[1] === 0x50) ||
        (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')
      if (!magicOk || buf.length < 1000) return NextResponse.json({ error: 'Storyboard image padhi nahi gayi — storyboard dobara banao.' }, { status: 400 })
      if (buf.length > 3_000_000) return NextResponse.json({ error: 'Storyboard image 3MB se badi hai — storyboard dobara banao.' }, { status: 400 })
      approvedStoryboard = buf
    }
    const clip = await buildSceneClip({
      title: String(s.title || 'Scene'),
      voiceLine: String(s.voiceLine || ''),
      visual: s.visual, imagePrompt: s.imagePrompt,
      durationSec: Number(s.durationSec) || 5,
      totalSec: Number(body?.totalSec) || undefined,
      aspect: body?.aspect === '16:9' ? '16:9' : '9:16',
      quality: normalizeQuality(body?.quality),
      planName: entitlement.planId,
      renderMode: renderPlan.mode,
      // MITO-class model chunav — server registry mein na ho/key na
      // ho to paid call hoga hi nahi, storyboard fallback milega.
      voiceProvider: parseVoiceProvider(body?.voiceProvider),
      // BYOK: user ki key/apna open-source server sirf is render ke
      // liye aata hai — server save/log nahi karta.
      voiceConfig: parseVoiceConfig(body?.voiceConfig),
      modelId: typeof body?.model === 'string' ? body.model.slice(0, 40) : undefined,
      characterImage,
      storyboardImage: approvedStoryboard,
      videoType: body?.videoType,
      idea: body?.idea ? String(body.idea).slice(0, 200) : undefined,
      topic: body?.topic ? String(body.topic).slice(0, 120) : undefined,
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
        'X-Mugtee-Character-Upload': characterImage ? 'yes' : 'no',
        'X-Mugtee-Render-Mode': clip.renderMode,
        'X-Mugtee-Requested-Mode': renderPlan.requestedMode,
        'X-Mugtee-Plan': entitlement.planId,
        'X-Mugtee-Credit-Cost': String(renderPlan.creditCost),
        'X-Mugtee-Quality': String(normalizeQuality(body?.quality)),
        'X-Mugtee-Provider': clip.provider,
        'X-Mugtee-Paid-Api-Used': clip.paidApiUsed ? 'yes' : 'no',
        'X-Mugtee-Prompt-QC': clip.promptQc,
        'X-Mugtee-Plan-Reason': encodeURIComponent(renderPlan.reason.slice(0, 300)),
      },
    })
  } catch (e: any) {
    const msg = String(e?.message || 'unknown')
    if (msg.startsWith('ELEVENLABS_KEY_MISSING') || msg.startsWith('ELEVENLABS_FAILED')) {
      const code = msg.split(':')[0]
      return NextResponse.json(
        { error: msg.replace(code + ': ', ''), code, creditCharged: false },
        { status: 400 })
    }
    if (msg.startsWith('IMAGE_ROUTE_DOWN')) {
      return NextResponse.json(
        { error: msg.replace('IMAGE_ROUTE_DOWN: ', ''), code: 'IMAGE_ROUTE_DOWN', creditCharged: false },
        { status: 502 })
    }
    return NextResponse.json({ error: 'Scene render fail: ' + msg }, { status: 500 })
  }
}

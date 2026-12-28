import { NextRequest, NextResponse } from 'next/server'
import { buildScenePrompt, characterSeed, storyboardImage } from '@/lib/mugtee-studio/animated-render.server'
import { checkFreeBetaLimit, clientIp } from '@/lib/mugtee-studio/beta-limit.server'
import { getRenderEntitlement } from '@/lib/mugtee-studio/entitlement.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

// Storyboard pehle (Vaibhav niyam, 28 Dec 2026 19:42 IST): video se
// pehle har scene ki alag storyboard image user ko dikhegi, taki koi
// changes ho to woh kar sake. OK ke baad hi video banega.
// Ye route sirf ek scene ki storyboard image deta hai — koi credit
// nahi katega, awaaz/animation nahi chalega. Image par Scene/Page
// number jaisa koi text nahi hoga (prompt mein no text pakka hai).
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as any
  const s = body?.scene
  if (!s) return NextResponse.json({ error: 'Scene chahiye.' }, { status: 400 })
  try {
    const entitlement = await getRenderEntitlement()
    if (entitlement.planId === 'free') {
      const lim = checkFreeBetaLimit(clientIp(req))
      if (!lim.ok) return NextResponse.json({ error: 'Aaj ki free seema poori ho gayi hai. Kal dobara try karo — is try ka koi credit nahi kata.', code: 'FREE_BETA_LIMIT', creditCharged: false, limit: lim.limit }, { status: 429 })
    }
    // User ki upload ki character image ho to storyboard wahi hogi —
    // har scene wahi locked character, dobara generation nahi.
    if (typeof body?.characterImage === 'string' && body.characterImage) {
      const m = body.characterImage.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/)
      if (!m) return NextResponse.json({ error: 'Character image sahi nahi hai — PNG, JPG ya WebP image do.' }, { status: 400 })
      const buf = Buffer.from(m[2], 'base64')
      const magicOk = (buf[0] === 0xff && buf[1] === 0xd8) || (buf[0] === 0x89 && buf[1] === 0x50) ||
        (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')
      if (!magicOk || buf.length < 1000) return NextResponse.json({ error: 'Character image padhi nahi gayi — doosri image try karo.' }, { status: 400 })
      if (buf.length > 3_000_000) return NextResponse.json({ error: 'Character image 3MB se badi hai — chhoti image do.' }, { status: 400 })
      return new NextResponse(buf as any, {
        headers: { 'Content-Type': `image/${m[1] === 'jpeg' ? 'jpeg' : m[1]}`, 'X-Mugtee-Image-Route': 'user-character-upload', 'X-Mugtee-Credit-Charged': 'no' },
      })
    }
    const character = {
      name: String(body?.character?.name || 'Main character').slice(0, 40),
      look: String(body?.character?.look || '').slice(0, 160),
      lookEn: body?.character?.lookEn ? String(body.character.lookEn).slice(0, 220) : undefined,
      voice: String(body?.character?.voice || '').slice(0, 80),
    }
    const aspect = body?.aspect === '16:9' ? '16:9' as const : '9:16' as const
    const prompt = buildScenePrompt({
      title: String(s.title || 'Scene'),
      voiceLine: String(s.voiceLine || ''),
      visual: s.visual, imagePrompt: s.imagePrompt,
      durationSec: Number(s.durationSec) || 5,
      aspect, character, videoType: body?.videoType,
    })
    // Redo par naya seed — wahi image dobara na aaye. Pehli baar
    // character seed pakka, taki har scene chehra/kapde ek jaise.
    const redo = Number(body?.redo) || 0
    const seed = characterSeed(character.name) + redo * 7919
    const img = await storyboardImage(prompt, aspect, seed)
    if (!img) {
      return NextResponse.json(
        { error: 'Storyboard image nahi bani — sab free image route abhi down hain. Koi credit nahi kata, thodi der baad dobara try karo.', code: 'IMAGE_ROUTE_DOWN', creditCharged: false },
        { status: 502 })
    }
    const mime = img.buffer[0] === 0x89 ? 'image/png' : img.buffer.toString('ascii', 0, 4) === 'RIFF' ? 'image/webp' : 'image/jpeg'
    return new NextResponse(img.buffer as any, {
      headers: { 'Content-Type': mime, 'X-Mugtee-Image-Route': img.route, 'X-Mugtee-Credit-Charged': 'no' },
    })
  } catch (e: any) {
    return NextResponse.json({ error: 'Storyboard fail: ' + String(e?.message || 'unknown') }, { status: 500 })
  }
}

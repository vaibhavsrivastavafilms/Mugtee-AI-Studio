import { NextRequest, NextResponse } from 'next/server'
import { execFile } from 'child_process'
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { resolveFfmpegPath } from '@/lib/video/ffmpeg-path.server'
import { animatedRenderConfigured } from '@/lib/mugtee-studio/animated-render.server'
import { buildSceneClip } from '@/lib/mugtee-studio/scene-clip.server'
import { parseVoiceConfig, parseVoiceProvider } from '@/lib/mugtee-studio/voice-providers.server'
import { resolveRenderPlan } from '@/lib/mugtee-studio/render-plan'
import { getRenderEntitlement } from '@/lib/mugtee-studio/entitlement.server'
import { sendLifecycleMail } from '@/lib/mail/lifecycle-mail.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

function run(bin: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: 240000 }, (err, _out, stderr) =>
      err ? reject(new Error(String(stderr).slice(-500))) : resolve())
  })
}

// Director plan -> asli MP4 ek hi call mein (chhoti film ke liye).
// Lambi film ke liye Director page per-scene job queue chalata hai:
// /render-scene har scene + /assemble aakhri jod — timeout nahi maarta.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as any
  const scenes = Array.isArray(body?.scenes) ? body.scenes.slice(0, 12) : []
  if (!scenes.length) return NextResponse.json({ error: 'Pehle plan banao, scene chahiye.' }, { status: 400 })
  const entitlement = await getRenderEntitlement()
  const renderPlan = resolveRenderPlan({
    planName: entitlement.planId,
    requestedMode: body?.renderMode,
  })
  const planName = entitlement.planId
  const aspect: '9:16' | '16:9' = body?.aspect === '16:9' ? '16:9' : '9:16'
  const character = {
    name: String(body?.character?.name || 'Main character').slice(0, 40),
    look: String(body?.character?.look || '').slice(0, 160),
    lookEn: body?.character?.lookEn ? String(body.character.lookEn).slice(0, 340) : undefined,
    voice: String(body?.character?.voice || '').slice(0, 80),
  }
  const ffmpeg = resolveFfmpegPath() || 'ffmpeg'
  const dir = await mkdtemp(join(tmpdir(), 'mugtee-render-'))
  try {
    const clips = await Promise.all(scenes.map((s: any, i: number) => buildSceneClip({
      title: String(s.title || `Scene ${i + 1}`),
      voiceLine: String(s.voiceLine || ''),
      visual: s.visual, imagePrompt: s.imagePrompt,
      durationSec: Number(s.durationSec) || 5,
      totalSec: scenes.reduce((a: number, x: any) => a + (Number(x.durationSec) || 5), 0),
      aspect, planName, renderMode: renderPlan.mode, character,
      voiceProvider: parseVoiceProvider(body?.voiceProvider),
      voiceConfig: parseVoiceConfig(body?.voiceConfig),
    })))
    const parts: string[] = []
    for (let i = 0; i < clips.length; i++) {
      const p = join(dir, `scene-${i}.mp4`)
      await writeFile(p, clips[i].buffer)
      parts.push(p)
    }
    const list = join(dir, 'list.txt')
    await writeFile(list, parts.map(p => `file '${p}'`).join('\n'))
    const final = join(dir, 'mugtee-video.mp4')
    await run(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', final])
    const buf = await readFile(final)
    const animatedCount = clips.filter(c => c.animated).length
    // Pehli video achievement mail (dedupe: sirf pehli baar). Fail ho to video nahi rukta.
    if (entitlement.userId) void sendLifecycleMail({ userId: entitlement.userId, event: 'first_video' })
    return new NextResponse(buf as any, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="mugtee-video.mp4"',
        'X-Mugtee-Voice-Route': clips[0]?.voiceRoute || 'caption-only',
        'X-Mugtee-Scenes': String(scenes.length),
        'X-Mugtee-Animated-Scenes': String(animatedCount),
        'X-Mugtee-Animated-Configured': animatedRenderConfigured() ? 'yes' : 'no',
        'X-Mugtee-Reason': encodeURIComponent(clips.map(c => c.reason).join(' ;; ').slice(0, 400)),
        'X-Mugtee-Image-Route': clips.map(c => c.imageRoute).join(','),
        'X-Mugtee-Render-Mode': animatedCount > 0 ? 'animation' : 'storyboard-motion',
        'X-Mugtee-Requested-Mode': renderPlan.requestedMode,
        'X-Mugtee-Plan': entitlement.planId,
        'X-Mugtee-Credit-Cost': String(renderPlan.creditCost),
        'X-Mugtee-Provider': clips.map(c => c.provider).join(','),
        'X-Mugtee-Paid-Api-Used': clips.some(c => c.paidApiUsed) ? 'yes' : 'no',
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
    return NextResponse.json({ error: 'Render fail hua: ' + msg }, { status: 500 })
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

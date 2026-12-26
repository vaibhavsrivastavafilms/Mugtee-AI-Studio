import { NextRequest, NextResponse } from 'next/server'
import { execFile } from 'child_process'
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { resolveFfmpegPath } from '@/lib/video/ffmpeg-path.server'
import { animatedRenderConfigured, renderAnimatedScene } from '@/lib/mugtee-studio/animated-render.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

function run(bin: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: 240000 }, (err, _out, stderr) =>
      err ? reject(new Error(String(stderr).slice(-500))) : resolve())
  })
}
const esc = (s: string) => s.replace(/\\/g, '').replace(/:/g, ' ').replace(/'/g, '').replace(/%/g, '').slice(0, 90)
const wrap = (s: string) => esc(s).replace(/(.{28,}?)\s/g, '$1\n')

// Director plan -> asli MP4.
// Animated scene render: WAN_API_URL env ho to har scene Wan/HF image-to-video
// se animate hota hai (Character Lock prompt ke saath), upar caption + watermark
// burn. Env na ho ya scene fail ho to caption-motion fallback — site nahi tootegi.
// Voice rule lock: VoiceStudio SIRF free plan, paid par kabhi nahi.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as any
  const scenes = Array.isArray(body?.scenes) ? body.scenes.slice(0, 12) : []
  if (!scenes.length) return NextResponse.json({ error: 'Pehle plan banao, scene chahiye.' }, { status: 400 })
  const planName = String(body?.planName || 'free').toLowerCase()
  const voiceRoute = planName === 'free'
    ? (process.env.VOICESTUDIO_API_URL || process.env.VOICESTUDIO_TTS_URL ? 'voicestudio' : 'caption-only')
    : (process.env.ELEVENLABS_API_KEY ? 'elevenlabs' : 'caption-only')
  const aspect: '9:16' | '16:9' = body?.aspect === '16:9' ? '16:9' : '9:16'
  const W = aspect === '16:9' ? 1280 : 720
  const H = aspect === '16:9' ? 720 : 1280
  const character = {
    name: String(body?.character?.name || 'Mugtee').slice(0, 40),
    look: String(body?.character?.look || 'black-gold hooded robot, gold cat ears').slice(0, 160),
    voice: String(body?.character?.voice || '').slice(0, 80),
  }
  const ffmpeg = resolveFfmpegPath() || 'ffmpeg'
  const dir = await mkdtemp(join(tmpdir(), 'mugtee-render-'))
  let animatedCount = 0
  try {
    const parts: string[] = []
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i]
      const dur = Math.min(15, Math.max(2, Number(s.durationSec) || 5))
      const title = wrap(String(s.title || `Scene ${i + 1}`))
      const line = wrap(String(s.voiceLine || ''))
      const out = join(dir, `scene-${i}.mp4`)
      const captionVf = [
        `drawtext=text='${title}':fontcolor=0xd4af37:fontsize=44:x=(w-text_w)/2:y=180:line_spacing=10`,
        `drawtext=text='${line}':fontcolor=white:fontsize=38:x=(w-text_w)/2:y=h-340:line_spacing=12:box=1:boxcolor=black@0.55:boxborderw=18`,
        `drawtext=text='mugtee.in':fontcolor=0xd4af37:fontsize=30:x=(w-text_w)/2:y=h-90`,
        'fade=t=in:st=0:d=0.4', `fade=t=out:st=${dur - 0.4}:d=0.4`,
      ].join(',')
      const animated = await renderAnimatedScene({
        title: String(s.title || ''), voiceLine: String(s.voiceLine || ''),
        visual: s.visual, imagePrompt: s.imagePrompt,
        durationSec: dur, aspect, character,
      })
      if (animated) {
        const raw = join(dir, `raw-${i}.mp4`)
        await writeFile(raw, animated)
        // Animated clip ko canvas par fit + duration lock + caption burn.
        await run(ffmpeg, ['-y', '-stream_loop', '-1', '-i', raw,
          '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
          '-t', String(dur),
          '-vf', `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=30,${captionVf}`,
          '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
          '-c:a', 'aac', '-shortest', out])
        animatedCount++
      } else {
        await run(ffmpeg, ['-y', '-f', 'lavfi', '-i', `color=c=0x141414:s=${W}x${H}:r=30:d=${dur}`,
          '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
          '-vf', captionVf, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
          '-c:a', 'aac', '-shortest', out])
      }
      parts.push(out)
    }
    const list = join(dir, 'list.txt')
    await writeFile(list, parts.map(p => `file '${p}'`).join('\n'))
    const final = join(dir, 'mugtee-video.mp4')
    await run(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', final])
    const buf = await readFile(final)
    return new NextResponse(buf as any, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="mugtee-video.mp4"',
        'X-Mugtee-Voice-Route': voiceRoute,
        'X-Mugtee-Scenes': String(scenes.length),
        'X-Mugtee-Animated-Scenes': String(animatedCount),
        'X-Mugtee-Animated-Configured': animatedRenderConfigured() ? 'yes' : 'no',
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: 'Render fail hua: ' + (e?.message || 'unknown') }, { status: 500 })
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

import 'server-only'
import { execFile } from 'child_process'
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { resolveFfmpegPath } from '@/lib/video/ffmpeg-path.server'
import { renderAnimatedSceneDetailed } from './animated-render.server'
import { renderCaptionPng } from './caption-overlay.server'
import { synthesizeVoiceStudioTts, synthesizeKokoroTts } from '@/lib/voice/local-tts.server'

// Ek scene ka final clip: animated (Wan) ya caption fallback + caption burn
// + voice. Voice rule lock: VoiceStudio SIRF free plan, paid par kabhi nahi
// (paid par Kokoro/ElevenLabs licence route).

export interface SceneClipInput {
  title: string
  voiceLine: string
  visual?: string
  imagePrompt?: string
  durationSec: number
  aspect: '9:16' | '16:9'
  planName: string
  character: { name: string; look: string; voice?: string }
}

export interface SceneClipResult {
  buffer: Buffer
  animated: boolean
  reason: string
  voiceRoute: string
  caption: boolean
  captionPngBytes: number
}

function run(bin: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: 240000 }, (err, _out, stderr) =>
      err ? reject(new Error((err.message + ' ' + String(stderr)).slice(-500))) : resolve())
  })
}

async function sceneVoice(text: string, planName: string): Promise<{ buffer: Buffer | null; route: string }> {
  if (!text.trim()) return { buffer: null, route: 'caption-only' }
  try {
    if (planName === 'free') {
      const vs = await synthesizeVoiceStudioTts(text).catch(() => null)
      if (vs) return { buffer: vs, route: 'voicestudio' }
      const ko = await synthesizeKokoroTts(text).catch(() => null)
      if (ko) return { buffer: ko, route: 'kokoro' }
      return { buffer: null, route: 'caption-only' }
    }
    // Paid plan: VoiceStudio bilkul nahi.
    const ko = await synthesizeKokoroTts(text).catch(() => null)
    if (ko) return { buffer: ko, route: 'kokoro' }
    return { buffer: null, route: process.env.ELEVENLABS_API_KEY ? 'elevenlabs-pending' : 'caption-only' }
  } catch {
    return { buffer: null, route: 'caption-only' }
  }
}

export async function buildSceneClip(s: SceneClipInput): Promise<SceneClipResult> {
  const W = s.aspect === '16:9' ? 1280 : 720
  const H = s.aspect === '16:9' ? 720 : 1280
  const dur = Math.min(15, Math.max(2, s.durationSec || 5))
  const ffmpeg = resolveFfmpegPath() || 'ffmpeg'
  const dir = await mkdtemp(join(tmpdir(), 'mugtee-scene-'))
  try {
    // Caption drawtext se nahi — live FFmpeg mein woh filter hi nahi hai.
    // Title + line + watermark ki PNG banti hai, FFmpeg overlay karta hai.
    const captionPng = renderCaptionPng({
      width: W, height: H, title: s.title, line: s.voiceLine, watermark: true,
    })

    const [animated, voice] = await Promise.all([
      renderAnimatedSceneDetailed({
        title: s.title, voiceLine: s.voiceLine, visual: s.visual,
        imagePrompt: s.imagePrompt, durationSec: dur, aspect: s.aspect, character: s.character,
      }),
      sceneVoice(s.voiceLine, s.planName),
    ])

    const out = join(dir, 'scene.mp4')
    const audioArgs: string[] = []
    if (voice.buffer) {
      const audioPath = join(dir, 'voice.mp3')
      await writeFile(audioPath, voice.buffer)
      audioArgs.push('-i', audioPath)
    } else {
      audioArgs.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100')
    }

    const fadeVf = `fade=t=in:st=0:d=0.4,fade=t=out:st=${Math.max(0.1, dur - 0.4)}:d=0.4`
    const encodePlain = (inputArgs: string[], vf: string) => run(ffmpeg, ['-y', ...inputArgs,
      ...audioArgs, '-t', String(dur), '-vf', vf,
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-shortest', out])
    // Caption PNG overlay: input 0 = video, 1 = caption PNG, 2 = audio.
    const encodeCaptioned = async (inputArgs: string[], baseVf: string) => {
      const capPath = join(dir, 'caption.png')
      await writeFile(capPath, captionPng as Buffer)
      // Text effect: caption neeche se slide-up + fade-in hokar aata hai.
      const capAnim = `[1:v]format=yuva420p,fade=t=in:st=0:d=0.5:alpha=1[cap]`
      const slideY = `'if(lt(t,0.5),(0.5-t)*180,0)'`
      const chain = baseVf
        ? `[0:v]${baseVf}[bg];${capAnim};[bg][cap]overlay=0:${slideY},${fadeVf}[v]`
        : `${capAnim};[0:v][cap]overlay=0:${slideY},${fadeVf}[v]`
      await run(ffmpeg, ['-y', ...inputArgs, '-loop', '1', '-i', capPath,
        ...audioArgs, '-t', String(dur), '-filter_complex', chain,
        '-map', '[v]', '-map', '2:a',
        '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-shortest', out])
    }
    const encode = async (inputArgs: string[], baseVf: string) => {
      if (captionPng) {
        try {
          await encodeCaptioned(inputArgs, baseVf)
          return
        } catch { /* caption fail — bina caption banao, video rukna nahi chahiye */ }
      }
      await encodePlain(inputArgs, baseVf ? `${baseVf},${fadeVf}` : fadeVf)
    }
    let reason = animated.reason
    if (animated.buffer) {
      const raw = join(dir, 'raw.mp4')
      await writeFile(raw, animated.buffer)
      const base = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=30`
      await encode(['-stream_loop', '-1', '-i', raw], base)
    } else if (animated.storyboard) {
      // Wan fail ho jaye to storyboard tasveer phenko mat — usi se
      // Ken Burns motion clip banao. Khaali kaala video kabhi nahi.
      // Zoom/pan effect har scene alag: zoom-in, zoom-out, pan-left, pan-right.
      const imgPath = join(dir, 'storyboard.jpg')
      await writeFile(imgPath, animated.storyboard)
      const frames = Math.round(dur * 30)
      const hash = [...(s.title + s.voiceLine)].reduce((a, c) => a + c.charCodeAt(0), 0)
      const moves = [
        `zoompan=z='min(zoom+0.0012,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`,
        `zoompan=z='if(eq(on,1),1.12,max(zoom-0.0012,1.0))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`,
        `zoompan=z='1.08':x='(iw-iw/zoom)*(1-on/${frames})':y='ih/2-(ih/zoom/2)'`,
        `zoompan=z='1.08':x='(iw-iw/zoom)*(on/${frames})':y='ih/2-(ih/zoom/2)'`,
      ]
      const kb = `scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},` +
        `${moves[hash % moves.length]}:d=${frames}:s=${W}x${H}:fps=30`
      await encode(['-i', imgPath], kb)
      reason = `storyboard-motion (Wan fail: ${animated.reason})`
    } else {
      // Tasveer bhi na mile to designed gradient frame + caption,
      // khaali kaala kabhi nahi.
      const gradIn = ['-f', 'lavfi', '-i',
        `gradients=s=${W}x${H}:c0=0x3a2a0a:c1=0x141414:c2=0x241a08:c3=0x0d0d0d:r=30:d=${dur}`]
      try {
        await encode(gradIn, '')
      } catch {
        await encode(['-f', 'lavfi', '-i', `color=c=0x241a08:s=${W}x${H}:r=30:d=${dur}`], '')
      }
      reason = `gradient-caption (${animated.reason})`
    }
    return {
      buffer: await readFile(out),
      animated: Boolean(animated.buffer),
      reason,
      voiceRoute: voice.route,
      caption: Boolean(captionPng),
      captionPngBytes: captionPng?.length || 0,
    }
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

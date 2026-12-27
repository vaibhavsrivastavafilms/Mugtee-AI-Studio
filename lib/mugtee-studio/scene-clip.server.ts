import 'server-only'
import { execFile } from 'child_process'
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { resolveFfmpegPath } from '@/lib/video/ffmpeg-path.server'
import { renderAnimatedSceneDetailed } from './animated-render.server'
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
}

function run(bin: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: 240000 }, (err, _out, stderr) =>
      err ? reject(new Error((err.message + ' ' + String(stderr)).slice(-500))) : resolve())
  })
}
const esc = (s: string) => s.replace(/\\/g, '').replace(/:/g, ' ').replace(/'/g, '').replace(/%/g, '').slice(0, 90)
const wrap = (s: string) => esc(s).replace(/(.{28,}?)\s/g, '$1\n')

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
    const title = wrap(s.title)
    const line = wrap(s.voiceLine)
    const captionVf = [
      `drawtext=text='${title}':fontcolor=0xd4af37:fontsize=44:x=(w-text_w)/2:y=180:line_spacing=10`,
      line ? `drawtext=text='${line}':fontcolor=white:fontsize=38:x=(w-text_w)/2:y=h-340:line_spacing=12:box=1:boxcolor=black@0.55:boxborderw=18` : '',
      `drawtext=text='mugtee.in':fontcolor=0xd4af37:fontsize=30:x=(w-text_w)/2:y=h-90`,
      'fade=t=in:st=0:d=0.4', `fade=t=out:st=${Math.max(0.1, dur - 0.4)}:d=0.4`,
    ].filter(Boolean).join(',')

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

    // Live server ke ffmpeg mein drawtext filter nahi hai (libfreetype
    // missing) — caption burn fail ho to bina caption ke dobara banao,
    // video rukna nahi chahiye.
    const fadeVf = `fade=t=in:st=0:d=0.4,fade=t=out:st=${Math.max(0.1, dur - 0.4)}:d=0.4`
    const encode = (inputArgs: string[], vf: string) => run(ffmpeg, ['-y', ...inputArgs,
      ...audioArgs, '-t', String(dur), '-vf', vf,
      '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-shortest', out])
    if (animated.buffer) {
      const raw = join(dir, 'raw.mp4')
      await writeFile(raw, animated.buffer)
      const base = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=30`
      try {
        await encode(['-stream_loop', '-1', '-i', raw], `${base},${captionVf}`)
      } catch {
        await encode(['-stream_loop', '-1', '-i', raw], `${base},${fadeVf}`)
      }
    } else {
      const colorIn = ['-f', 'lavfi', '-i', `color=c=0x141414:s=${W}x${H}:r=30:d=${dur}`]
      try {
        await encode(colorIn, captionVf)
      } catch {
        await encode(colorIn, fadeVf)
      }
    }
    return {
      buffer: await readFile(out),
      animated: Boolean(animated.buffer),
      reason: animated.reason,
      voiceRoute: voice.route,
    }
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

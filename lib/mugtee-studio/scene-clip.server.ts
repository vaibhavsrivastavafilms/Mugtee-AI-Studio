import 'server-only'
import { execFile } from 'child_process'
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { resolveFfmpegPath } from '@/lib/video/ffmpeg-path.server'
import { renderAnimatedSceneDetailed } from './animated-render.server'
import { renderCaptionPng } from './caption-overlay.server'
import { synthesizeSceneVoice, type VoiceConfigInput, type VoiceProviderChoice } from './voice-providers.server'
import type { RenderMode } from './render-plan'
import { researchSceneImagePrompt } from './research-image-prompt.server'

// Ek scene ka final clip: animated (Wan) ya caption fallback + caption burn
// + voice. Voice rule lock: VoiceStudio SIRF free plan, paid par kabhi nahi
// (paid par Kokoro/ElevenLabs licence route).

export interface SceneClipInput {
  title: string
  voiceLine: string
  visual?: string
  imagePrompt?: string
  durationSec: number
  /** Poori film ki kul lambai — bitrate isse tay hota hai taaki saare
   * scene milkar Vercel ki 4.5MB payload seema ke andar rahein.
   * 27 Dec raat Vaibhav ka 7-scene video isi seema par 413 se fail hua. */
  totalSec?: number
  aspect: '9:16' | '16:9'
  /** Chuni quality — asal output size yahi hoga (360, 720 ya 1080). */
  quality?: 360 | 720 | 1080
  planName: string
  /** Server se resolve hua mode — free par storyboard-motion pakka. */
  renderMode?: RenderMode
  /** MITO-class video model id (model-registry.ts), animation mode mein. */
  modelId?: string
  /** User ki chuni awaaz — ElevenLabs (server/BYOK key) ya open-source. */
  voiceProvider?: VoiceProviderChoice
  /** BYOK key/server — sirf is render ke liye, save nahi hota. */
  voiceConfig?: VoiceConfigInput
  character: { name: string; look: string; voice?: string; lookEn?: string }
  /** User ki character image — sirf is render ke liye, save nahi. */
  characterImage?: Buffer
  /** User ki OK ki hui storyboard image — video isi se banega. */
  storyboardImage?: Buffer
  /** User ka chuna video type. */
  videoType?: string
  /** Research prompt ke liye asal idea/topic. */
  idea?: string
  topic?: string
}

export interface SceneClipResult {
  buffer: Buffer
  animated: boolean
  reason: string
  voiceRoute: string
  music: boolean
  caption: boolean
  captionPngBytes: number
  imageRoute: string
  renderMode: RenderMode
  provider: string
  paidApiUsed: boolean
  promptQc: string
}

function run(bin: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: 240000 }, (err, _out, stderr) =>
      err ? reject(new Error((err.message + ' ' + String(stderr)).slice(-500))) : resolve())
  })
}

export async function buildSceneClip(s: SceneClipInput): Promise<SceneClipResult> {
  // Quality asal output hai: 360 chuna to 360x640/640x360 hi
  // banega aur aadha credit lagega; 720 par 720x1280/1280x720;
  // 1080 par asal 1080x1920/1920x1080 file, dugna credit.
  const q = s.quality === 360 ? 360 : s.quality === 1080 ? 1080 : 720
  const W = s.aspect === '16:9' ? Math.round(q * 16 / 9) : q
  const H = s.aspect === '16:9' ? q : Math.round(q * 16 / 9)
  let dur = Math.min(15, Math.max(2, s.durationSec || 5))
  const ffmpeg = resolveFfmpegPath() || 'ffmpeg'
  const dir = await mkdtemp(join(tmpdir(), 'mugtee-scene-'))
  try {
    // Caption drawtext se nahi — live FFmpeg mein woh filter hi nahi hai.
    // Title + line + watermark ki PNG banti hai, FFmpeg overlay karta hai.
    const captionPng = renderCaptionPng({
      // Watermark sirf free plan par — paid Creator/Studio par nahi.
      width: W, height: H, title: s.title, line: s.voiceLine,
      watermark: s.planName === 'free',
    })

    // Research karke prompt (28 Dec 22:48): approved storyboard na
    // ho to image script ke according bane, generic mahaul nahi.
    const researchedPrompt = (!s.storyboardImage && !s.characterImage)
      ? (await researchSceneImagePrompt({
          idea: s.idea || s.topic || s.title, topic: s.topic,
          sceneTitle: s.title, voiceLine: s.voiceLine, visual: s.visual,
          character: s.character, aspect: s.aspect, videoType: s.videoType,
        }).catch(() => null))?.prompt
      : undefined
    const [animated, voice] = await Promise.all([
      renderAnimatedSceneDetailed({
        title: s.title, voiceLine: s.voiceLine, visual: s.visual,
        imagePrompt: researchedPrompt || s.imagePrompt, durationSec: dur, aspect: s.aspect, character: s.character,
        mode: s.renderMode === 'animation' ? 'animation' : 'storyboard-motion',
        quality: q,
        modelId: s.modelId,
        characterImage: s.characterImage,
        storyboardImage: s.storyboardImage,
        videoType: s.videoType,
        allowPaidApi: s.planName !== 'free',
      }),
      synthesizeSceneVoice({
        text: s.voiceLine, planName: s.planName,
        provider: s.voiceProvider || 'opensource',
        config: s.voiceConfig, voiceHint: s.character.voice, characterName: s.character.name,
      }),
    ])

    const out = join(dir, 'scene.mp4')
    // Audio pehle ek file mein: Hindi voice + halka background music bed
    // (procedural pad, koi licence nahi, koi paisa nahi). Pehle music
    // tha hi nahi aur voice env na hone se video silent banta tha.
    let music = false
    const audioPath = join(dir, 'audio.wav')
    try {
      // Root sirf character se — poori film ke har scene mein ek hi
      // sur-taal, pehle title badalte hi sur badal jata tha.
      const hash = [...s.character.name].reduce((a, c) => a + c.charCodeAt(0), 0)
      const root = [261.63, 293.66, 329.63, 349.23][hash % 4]
      const pad = [1, 1.26, 1.5, 2].map((r, i) =>
        `${[0.14, 0.11, 0.11, 0.07][i]}*sin(2*PI*${(root * r).toFixed(2)}*t)`).join('+')
      // Halki dhun: pentatonic pluck notes, har 0.45 sec ek, 3.6 sec loop.
      const pluck = [2, 2.52, 3, 2.52, 2.25, 2, 1.68, 2].map((r, i) =>
        `0.055*sin(2*PI*${(root * r).toFixed(2)}*t)*exp(-4*mod(t-${(i * 0.45).toFixed(2)},3.6))`).join('+')
      const chord = `${pad}+${pluck}`
      const musicIn = ['-f', 'lavfi', '-i', `aevalsrc='${chord}':s=44100`]
      if (voice.buffer) {
        const voicePath = join(dir, 'voice.mp3')
        await writeFile(voicePath, voice.buffer)
        // Voice scene se lambi ho to scene badhao, shabd katne nahi chahiye.
        const vDur = await new Promise<number>((resolve) => {
          execFile(ffmpeg, ['-i', voicePath], { timeout: 30000 }, (_e, _o, stderr) => {
            const m = String(stderr).match(/Duration: (\d+):(\d+):([\d.]+)/)
            resolve(m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0)
          })
        })
        if (vDur > 0) dur = Math.min(15, Math.max(dur, vDur + 0.4))
        const fadeOut = Math.max(0.5, dur - 0.8).toFixed(2)
        try {
          // Audio mastering (28 Dec): voice saaf + loudness barabar
          // (loudnorm -16 LUFS, phone par tez), music bolte samay
          // sidechain se khud neeche (ducking), amix normalize=0 —
          // pehle amix awaaz aadhi kar deta tha, video halka sunta tha.
          await run(ffmpeg, ['-y', '-i', voicePath, ...musicIn, '-filter_complex',
            `[1:a]aresample=48000,lowpass=f=1400,aecho=0.8:0.7:180:0.22,volume=0.42,` +
            `tremolo=f=0.5:d=0.3,afade=t=in:d=0.8,afade=t=out:st=${fadeOut}:d=0.8[musraw];` +
            `[0:a]aresample=48000,highpass=f=80,acompressor=threshold=-18dB:ratio=3:attack=5:release=120,` +
            `loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,asplit=2[vox][voxsc];` +
            `[musraw][voxsc]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[mus];` +
            `[vox][mus]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,` +
            `alimiter=limit=0.95,apad[a]`,
            '-map', '[a]', '-t', String(dur), audioPath])
        } catch {
          // Naya filter kisi FFmpeg par na chale to purana raasta —
          // video silent kabhi nahi banega.
          await run(ffmpeg, ['-y', '-i', voicePath, ...musicIn, '-filter_complex',
            `[1:a]volume=0.32,tremolo=f=0.5:d=0.4,afade=t=in:d=0.8,afade=t=out:st=${fadeOut}:d=0.8[mus];` +
            `[0:a]aresample=44100,volume=1.4[vox];[vox][mus]amix=inputs=2:duration=first:dropout_transition=0,apad[a]`,
            '-map', '[a]', '-t', String(dur), audioPath])
        }
      } else {
        await run(ffmpeg, ['-y', ...musicIn, '-af',
          `aresample=48000,lowpass=f=1400,aecho=0.8:0.7:180:0.22,volume=0.7,tremolo=f=0.5:d=0.3,afade=t=in:d=0.8,afade=t=out:st=${Math.max(0.5, dur - 0.8).toFixed(2)}:d=0.8`,
          '-t', String(dur), audioPath])
      }
      music = true
    } catch { music = false }
    const audioArgs: string[] = music
      ? ['-i', audioPath]
      : ['-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100']

    // Kaale frame band (Vaibhav QC 28 Dec raat): har scene par
    // fade-in/out se beech mein kaala frame aata tha, continuity
    // toot-ti thi. Scene jod assemble ka xfade karega, yahan fade nahi.
    const fadeVf = `null`
    // Bitrate cap: bina cap ke ek scene ~1.6MB banta tha, 7 scene =
    // ~11MB, assemble par Vercel 413 FUNCTION_PAYLOAD_TOO_LARGE.
    // Kul film ~3.6MB ke andar rakho (upload + final response dono).
    const totalSec = Math.max(dur, Math.min(180, s.totalSec || dur))
    // Bitrate cap quality se: 1080 par zyada bitrate warna badi file
    // bhi dhundli lagegi; kul size ka budget (3.6MB, Vercel seema)
    // phir bhi wahi rakha hai.
    const capKbps = q === 1080 ? 1400 : q === 360 ? 400 : 650
    const vKbps = Math.max(280, Math.min(capKbps, Math.floor((3600 * 8) / totalSec) - 96))
    const crf = q === 1080 ? '23' : q === 360 ? '29' : '27'
    const encodeArgs = ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
      '-crf', crf, '-maxrate', `${vKbps}k`, '-bufsize', `${vKbps * 2}k`,
      '-c:a', 'aac', '-b:a', '96k']
    const encodePlain = (inputArgs: string[], vf: string) => run(ffmpeg, ['-y', ...inputArgs,
      ...audioArgs, '-t', String(dur), '-vf', vf,
      ...encodeArgs, '-shortest', out])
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
        ...encodeArgs, '-shortest', out])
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
      // Neeche ki 9% patti kaato — free image route ka apna watermark
      // wahi kone mein aata tha (27 Dec QC frame mein dikha).
      const sharpen = q === 1080 ? ',unsharp=5:5:0.6:5:5:0.0' : ''
      const base = `crop=iw:ih*0.91:0:0,scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}${sharpen},fps=30`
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
      const kb = `crop=iw:ih*0.91:0:0,scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W * 2}:${H * 2},` +
        `${moves[hash % moves.length]}:d=${frames}:s=${W}x${H}:fps=30`
      await encode(['-i', imgPath], kb)
      reason = s.renderMode === 'animation'
        ? `storyboard-motion fallback (${animated.reason})`
        : animated.reason
    } else {
      // Tasveer na mile to gradient/khaali video final kabhi nahi
      // (Gate 2 lock, 27 Dec QC B1). Saaf error do taaki user dobara
      // try kare; is route par credit kata hi nahi, error mein saaf hai.
      throw new Error('IMAGE_ROUTE_DOWN: Tasveer abhi nahi ban pa rahi, free image route down hai. Thodi der mein dobara try karo — is try ka koi credit nahi kata.')
    }
    return {
      buffer: await readFile(out),
      animated: Boolean(animated.buffer),
      reason,
      voiceRoute: voice.route,
      music,
      caption: Boolean(captionPng),
      captionPngBytes: captionPng?.length || 0,
      imageRoute: animated.imageRoute,
      renderMode: animated.buffer ? 'animation' : 'storyboard-motion',
      provider: animated.provider,
      paidApiUsed: animated.paidApiUsed,
      promptQc: animated.promptQc,
    }
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

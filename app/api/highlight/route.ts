import { NextResponse } from 'next/server'
import fs from 'fs/promises'; import os from 'os'; import path from 'path'
import { spawn } from 'child_process'
import { resolveFfmpegPath } from '@/lib/video/ffmpeg-path.server'
import { pickMoments } from '@/lib/mugtee-studio/highlight'
import { renderCaptionPng } from '@/lib/mugtee-studio/caption-overlay.server'
export const maxDuration = 300
function run(bin: string, args: string[]): Promise<string> {
  return new Promise((resolve) => {
    const p = spawn(bin, args); let err = ''
    p.stderr.on('data', d => { err += d }); p.on('error', () => resolve(err)); p.on('close', () => resolve(err))
  })
}
const times = (s: string, re: RegExp) => [...s.matchAll(re)].map(m => parseFloat(m[1]))
export async function POST(req: Request) {
  const ffmpeg = resolveFfmpegPath() || 'ffmpeg'
  const form = await req.formData().catch(() => null)
  const file = form?.get('video') as File | null
  if (!file) return NextResponse.json({ error: 'Video file do.' }, { status: 400 })
  if (file.size > 200 * 1024 * 1024) return NextResponse.json({ error: 'Video 200MB se chhota rakho.' }, { status: 413 })
  const plan = String(form?.get('plan') || 'free')
  const caption = String(form?.get('caption') || 'Highlight').slice(0, 80).replace(/[':]/g, '')
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mugtee-hl-'))
  try {
    const input = path.join(dir, 'in.mp4'); const output = path.join(dir, 'highlight.mp4')
    await fs.writeFile(input, Buffer.from(await file.arrayBuffer()))
    // Duration ffmpeg se hi naapo — Vercel par ffprobe hota hi nahi,
    // pehle duration 60 maan liya jaata tha aur 8 sec video mein 42 sec
    // ke nakli moments bante the (QC B4).
    const probeLog = await run(ffmpeg, ['-i', input])
    const dm = probeLog.match(/Duration: (\d+):(\d+):([\d.]+)/)
    const duration = dm ? Number(dm[1]) * 3600 + Number(dm[2]) * 60 + Number(dm[3]) : 0
    if (!duration) return NextResponse.json({ error: 'Video padh nahi paaye. Doosra video try karo.' }, { status: 400 })
    // Scene change + zor ki awaaz (silence ke beech wale hisse) pakdo
    const sceneLog = await run(ffmpeg, ['-i', input, '-vf', "select='gt(scene,0.4)',metadata=print", '-f', 'null', '-'])
    const silenceLog = await run(ffmpeg, ['-i', input, '-af', 'silencedetect=noise=-35dB:d=0.6', '-f', 'null', '-'])
    const loud = times(silenceLog, /silence_end: ([\d.]+)/g)
    // Asal moment: har second ki awaaz energy (RMS) naapo, sabse tez
    // hisse chuno. Scene-change aur silence-end sirf bonus score hain.
    const energyLog = await run(ffmpeg, ['-i', input, '-af',
      'aresample=8000,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level', '-f', 'null', '-'])
    const perSec = new Map<number, number>()
    let curT = -1
    for (const line of energyLog.split('\n')) {
      const tm = line.match(/pts_time:([\d.]+)/); if (tm) curT = Math.floor(parseFloat(tm[1]))
      const rm = line.match(/RMS_level=(-?[\d.]+|-inf)/)
      if (rm && curT >= 0) {
        const v = rm[1] === '-inf' ? -90 : parseFloat(rm[1])
        perSec.set(curT, Math.max(perSec.get(curT) ?? -90, v))
      }
    }
    const clipLen = Math.min(6, Math.max(1, Math.floor(duration)))
    const ranked = [...perSec.entries()]
      .filter(([t]) => t + clipLen <= duration)
      .sort((a, b) => b[1] - a[1])
    // Sirf sabse tez hisse ke 12dB ke andar wale second — shaant hisse
    // highlight mein ghusne nahi chahiye.
    const energyTop = ranked.filter(([, v]) => ranked.length && v >= ranked[0][1] - 12)
      .slice(0, 18).map(([t]) => t)
    const shortVideo = duration <= 15
    const moments = shortVideo
      ? [{ start: 0, score: 1, reason: 'poora-video-chhota-hai' }]
      : pickMoments(duration, times(sceneLog, /pts_time:([\d.]+)/g), energyTop.length ? energyTop : loud)
    // Transcribe: WHISPER_API_URL ho to captions wahan se, warna user caption
    let captionText = caption
    if (process.env.WHISPER_API_URL) {
      try {
        const fd = new FormData(); fd.append('file', new Blob([await fs.readFile(input)]), 'in.mp4')
        const r = await fetch(process.env.WHISPER_API_URL, { method: 'POST', body: fd })
        if (r.ok) captionText = String((await r.json()).text || caption).slice(0, 120).replace(/[':]/g, '')
      } catch { /* caption fallback */ }
    }
    const clip = shortVideo ? Math.floor(duration) : Math.min(6, Math.max(1, Math.floor(duration)))
    const filters = moments.map((m, i) =>
      `[0:v]trim=${m.start}:${m.start + clip},setpts=PTS-STARTPTS,crop='min(iw,ih*9/16)':ih,scale=720:1280[v${i}];[0:a]atrim=${m.start}:${m.start + clip},asetpts=PTS-STARTPTS[a${i}]`).join(';')
    const concat = moments.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${moments.length}:v=1:a=1[v][a]`
    // Caption drawtext se nahi — live FFmpeg mein woh filter hi nahi hai.
    // Caption PNG bankar overlay hoti hai; free plan par watermark bhi.
    const captionPng = renderCaptionPng({
      width: 720, height: 1280, line: captionText, watermark: plan === 'free',
    })
    if (captionPng) {
      const capPath = path.join(dir, 'caption.png')
      await fs.writeFile(capPath, captionPng)
      await run(ffmpeg, ['-y', '-i', input, '-loop', '1', '-i', capPath,
        '-filter_complex', `${filters};${concat};[v][1:v]overlay=0:0[out]`,
        '-map', '[out]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac', '-shortest', output])
    }
    // Caption fail ho to bina caption banao, video rukna nahi chahiye.
    if (!(await fs.stat(output).catch(() => null))?.size) {
      await run(ffmpeg, ['-y', '-i', input, '-filter_complex', `${filters};${concat}`,
        '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac', '-shortest', output])
    }
    const data = await fs.readFile(output).catch(() => null)
    if (!data?.length) return NextResponse.json({ error: 'Highlight nahi bana. Doosra video try karo.' }, { status: 502 })
    return new NextResponse(new Uint8Array(data), { headers: {
      'Content-Type': 'video/mp4', 'Content-Disposition': 'attachment; filename="mugtee-highlight.mp4"',
      'X-Mugtee-Moments': moments.map(m => `${m.start}s:${m.reason}`).join(','),
      'X-Mugtee-Duration': String(Math.round(duration)),
      ...(shortVideo ? { 'X-Mugtee-Note': encodeURIComponent('Video chhota hai, isliye poora video vertical highlight bana diya.') } : {}),
    } })
  } finally { await fs.rm(dir, { recursive: true, force: true }).catch(() => undefined) }
}

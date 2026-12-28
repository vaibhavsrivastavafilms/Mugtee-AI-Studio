import { NextRequest, NextResponse } from 'next/server'
import { execFile } from 'child_process'
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { resolveFfmpegPath } from '@/lib/video/ffmpeg-path.server'
import { getRenderEntitlement } from '@/lib/mugtee-studio/entitlement.server'
import { sendLifecycleMail } from '@/lib/mail/lifecycle-mail.server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 120

function run(bin: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: 110000 }, (err, _out, stderr) =>
      err ? reject(new Error((err.message + ' ' + String(stderr)).slice(-500))) : resolve())
  })
}

// Scene clips (multipart, field "clips") jodkar ek MP4 — job queue ka aakhri kadam.
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null)
  const files = form?.getAll('clips').filter(f => f instanceof File) as File[] | undefined
  if (!files?.length) return NextResponse.json({ error: 'Clips chahiye.' }, { status: 400 })
  const targetSec = Math.max(0, Math.min(900, Number(form?.get('targetSec')) || 0))
  const ffmpeg = resolveFfmpegPath() || 'ffmpeg'
  const dir = await mkdtemp(join(tmpdir(), 'mugtee-assemble-'))
  try {
    const parts: string[] = []
    for (let i = 0; i < files.length; i++) {
      const p = join(dir, `clip-${i}.mp4`)
      await writeFile(p, Buffer.from(await files[i].arrayBuffer()))
      parts.push(p)
    }
    const list = join(dir, 'list.txt')
    await writeFile(list, parts.map(p => `file '${p}'`).join('\n'))
    const final = join(dir, 'mugtee-video.mp4')
    // Scene transition smooth: clips ke beech 0.5 sec xfade + audio
    // acrossfade. Fail ho to purana concat raasta, video rukega nahi.
    // Final file bhi ~3.6MB ke andar: Vercel response seema 4.5MB hai,
    // bina cap ke 7-scene final ~11MB hokar download hi fail hota tha.
    const durs: number[] = []
    for (const part of parts) {
      const dur = await new Promise<number>((resolve) => {
        execFile(ffmpeg, ['-i', part], { timeout: 30000 }, (_e, _o, stderr) => {
          const m = String(stderr).match(/Duration: (\d+):(\d+):([\d.]+)/)
          resolve(m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 5)
        })
      })
      durs.push(Math.max(1, dur))
    }
    const totalSec = durs.reduce((a, b) => a + b, 0)
    const vKbps = Math.max(280, Math.min(650, Math.floor((3600 * 8) / Math.max(1, totalSec)) - 96))
    const encodeArgs = ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
      '-crf', '27', '-maxrate', `${vKbps}k`, '-bufsize', `${vKbps * 2}k`,
      '-c:a', 'aac', '-b:a', '96k']
    let joined = false
    if (parts.length > 1) {
      try {
        const T = 0.5
        const inputs = parts.flatMap((part) => ['-i', part])
        // Pushpa complaint fix: xfade har jod par 0.5 sec kha jaata
        // tha, 16 sec chuna to 14.5 sec banta tha. Har clip (aakhri
        // chhodkar) ko transition jitna aage badhao taaki kul
        // duration chune hue samay ke barabar rahe.
        const filters: string[] = []
        for (let i = 0; i < parts.length - 1; i++) {
          filters.push(`[${i}:v]tpad=stop_mode=clone:stop_duration=${T}[vp${i}]`)
          filters.push(`[${i}:a]apad,atrim=0:${(durs[i] + T).toFixed(2)}[ap${i}]`)
        }
        let vChain = '[vp0]'
        let aChain = '[ap0]'
        let offset = durs[0]
        for (let i = 1; i < parts.length; i++) {
          const vOut = i === parts.length - 1 ? '[v]' : `[vx${i}]`
          const aOut = i === parts.length - 1 ? '[a]' : `[ax${i}]`
          const vIn = i < parts.length - 1 ? `[vp${i}]` : `[${i}:v]`
          const aIn = i < parts.length - 1 ? `[ap${i}]` : `[${i}:a]`
          filters.push(`${vChain}${vIn}xfade=transition=fade:duration=${T}:offset=${offset.toFixed(2)}${vOut}`)
          filters.push(`${aChain}${aIn}acrossfade=d=${T}${aOut}`)
          vChain = vOut
          aChain = aOut
          offset += durs[i]
        }
        await run(ffmpeg, ['-y', ...inputs, '-filter_complex', filters.join(';'),
          '-map', '[v]', '-map', '[a]',
          ...encodeArgs, '-movflags', '+faststart', final])
        joined = true
      } catch { joined = false }
    }
    if (!joined) {
      try {
        await run(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', final])
      } catch {
        await run(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, ...encodeArgs, '-movflags', '+faststart', final])
      }
    }
    // Chuna samay pakka: final chhota reh gaya ho to aakhri frame
    // rok kar targetSec tak badhao. Lamba ho (awaaz lambi) to
    // shabd kaatkar chhota kabhi nahi karenge.
    if (targetSec > 0) {
      const finalDur = await new Promise<number>((resolve) => {
        execFile(ffmpeg, ['-i', final], { timeout: 30000 }, (_e, _o, stderr) => {
          const m = String(stderr).match(/Duration: (\d+):(\d+):([\d.]+)/)
          resolve(m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0)
        })
      })
      if (finalDur > 0 && finalDur < targetSec - 0.15) {
        const padded = join(dir, 'padded.mp4')
        try {
          await run(ffmpeg, ['-y', '-i', final, '-filter_complex',
            `[0:v]tpad=stop_mode=clone:stop_duration=${(targetSec - finalDur).toFixed(2)}[v];[0:a]apad[a]`,
            '-map', '[v]', '-map', '[a]', '-t', String(targetSec), ...encodeArgs, '-movflags', '+faststart', padded])
          await writeFile(final, await readFile(padded))
        } catch { /* pad fail ho to asal final hi jayega */ }
      }
    }
    const buf = await readFile(final)
    // Pehli video achievement mail (dedupe: sirf pehli baar).
    void getRenderEntitlement().then(e => {
      if (e.userId) void sendLifecycleMail({ userId: e.userId, event: 'first_video' })
    }).catch(() => {})
    return new NextResponse(buf as any, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="mugtee-video.mp4"', 'Content-Length': String(buf.length), 'Cache-Control': 'no-store',
        'X-Mugtee-Scenes': String(files.length),
      },
    })
  } catch (e: any) {
    return NextResponse.json({ error: 'Jod fail hua: ' + (e?.message || 'unknown') }, { status: 500 })
  } finally {
    rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

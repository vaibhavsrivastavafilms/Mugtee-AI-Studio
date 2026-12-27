import { NextRequest, NextResponse } from 'next/server'
import { execFile } from 'child_process'
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { tmpdir } from 'os'
import { join } from 'path'
import { resolveFfmpegPath } from '@/lib/video/ffmpeg-path.server'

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
    try {
      await run(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', final])
    } catch {
      await run(ffmpeg, ['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', final])
    }
    const buf = await readFile(final)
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
